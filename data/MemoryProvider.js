// data/MemoryProvider.js
// In-memory database provider for the hosted demo (DB_PROVIDER=memory).
// Mirrors MongoDBProvider's behaviour using plain Maps. Everything, including
// uploaded files, lives in RAM: a restart wipes it and re-seeds the demo data.

const crypto = require("crypto");
const { Readable } = require("stream");
const bcryptjs = require("bcryptjs");
const DatabaseProvider = require("./databaseProvider");
const config = require("../config/app.config");
const demo = require("./demoData");

// Upload limits so visitors can't exhaust the server's memory
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB per file
const MAX_TOTAL_BYTES = 50 * 1024 * 1024; // 50 MB across all uploads

// 24 hex chars, same shape as a MongoDB ObjectId
const newId = () => crypto.randomBytes(12).toString("hex");
const isId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/.test(id);
const byNewest = (a, b) => b.createdAt - a.createdAt;

// Mongoose casts form strings to the schema types; do the same here
const toNumber = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
const toDate = (v) => (v === null || v === undefined || v === "" ? null : new Date(v));
function castItem(data) {
  const out = { ...data };
  if ("dateAcquired" in out) out.dateAcquired = toDate(out.dateAcquired);
  if ("currentOwner" in out) out.currentOwner = out.currentOwner == null ? null : String(out.currentOwner);
  return out;
}

class MemoryProvider extends DatabaseProvider {
  constructor() {
    super();
    this.providerKey = "memory";
    this.providerLabel = "In-memory (demo)";

    this.users = new Map();
    this.items = new Map();
    this.histories = new Map();
    this.apiKeys = new Map();
    this.categories = new Map();
    this.files = { items: new Map(), docs: new Map() };
    this.storedBytes = 0;
  }

  async connect() {
    await this.seed();
    console.log(
      `Memory provider seeded: ${this.users.size} users, ${this.items.size} items, ${this.histories.size} history entries`,
    );
  }

  async seed() {
    for (const [name, subs] of Object.entries(demo.categories)) {
      const parent = this.insertCategory(name, null);
      for (const sub of subs) this.insertCategory(sub, parent.id);
    }

    const passwordHash = await bcryptjs.hash(demo.DEMO_PASSWORD, 10);
    const userIds = {};
    for (const u of demo.users) {
      const disabled = u.status === "Disabled";
      const user = {
        id: newId(),
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
        status: disabled ? "Disabled" : "Active",
        createdAt: new Date(Date.now() - 60 * demo.DAY),
        disabledAt: disabled ? new Date(Date.now() - 3 * demo.DAY) : null,
      };
      this.users.set(user.id, user);
      userIds[u.key] = user.id;
    }

    const itemIds = {};
    for (const [i, it] of demo.items.entries()) {
      const png = await demo.makeImage(it);
      const imageName = this.storeFile("items", `${it.serial}.png`, png, "image/png", false);
      const item = {
        id: newId(),
        name: it.name,
        serial: it.serial,
        model: it.model,
        brand: it.brand,
        category: it.category,
        subCategory: it.subCategory,
        status: it.status,
        currentOwner: it.owner ? userIds[it.owner] : null,
        dateAcquired: new Date(Date.now() - (400 - i * 30) * demo.DAY),
        description: `${it.brand} ${it.model}, tagged ${it.serial}.`,
        imageName,
        imageAlt: `${it.name} placeholder image`,
      };
      this.items.set(item.id, item);
      itemIds[it.serial] = item.id;
    }

    for (const h of demo.buildHistory(itemIds, userIds)) {
      const entry = { id: newId(), ...h };
      this.histories.set(entry.id, entry);
    }
  }

  // ===== HELPERS =====
  normalizeEmail(email) {
    return String(email).trim().toLowerCase();
  }

  // Copies so callers can't mutate stored records by accident (Mongo's .lean() gives fresh objects too)
  mapUser(user) {
    return user ? { ...user } : null;
  }

  mapItem(item) {
    return item ? { ...item } : null;
  }

  withImage(item) {
    return item ? { ...this.mapItem(item), imageUrl: this.getImageUrl(item.imageName) } : null;
  }

  mapApiKey(key) {
    return key ? { ...key } : null;
  }

  mapItemHistory(history) {
    if (!history) return null;
    return {
      id: history.id,
      itemId: String(history.itemId),
      userId: String(history.userId),
      action: history.action,
      duration: history.duration || null,
      referenceLink: history.referenceLink || null,
      createdAt: history.createdAt,
      returnedAt: history.returnedAt,
    };
  }

  mapCategory(category) {
    return category ? { id: category.id, name: category.name, parentId: category.parentId } : null;
  }

  getImageUrl(imageName) {
    if (!imageName) return null;
    return `${config.BASE_URL}/api/files/items/${imageName}`;
  }

  getDocumentUrl(imageName) {
    if (!imageName) return null;
    return `${config.BASE_URL}/api/files/docs/${imageName}`;
  }

  // ===== FILES =====
  storeFile(bucket, filename, buffer, mimeType, enforceLimits = true) {
    if (enforceLimits) {
      if (buffer.length > MAX_FILE_BYTES) {
        throw new Error("File too large for the demo (max 2 MB)");
      }
      if (this.storedBytes + buffer.length > MAX_TOTAL_BYTES) {
        throw new Error("Demo storage is full. It resets when the server restarts.");
      }
    }
    const id = newId();
    this.files[bucket].set(id, { buffer, contentType: mimeType, filename });
    this.storedBytes += buffer.length;
    return id;
  }

  async uploadItem(filename, buffer, mimeType) {
    return this.storeFile("items", filename, buffer, mimeType);
  }

  async uploadFile(filename, buffer, mimeType) {
    return this.storeFile("docs", filename, buffer, mimeType);
  }

  async getFile(bucket, id) {
    if (!isId(id) || !this.files[bucket]) return null;
    const file = this.files[bucket].get(id);
    if (!file) return null;

    return {
      type: "stream",
      data: Readable.from(file.buffer),
      contentType: file.contentType || "application/octet-stream",
      filename: file.filename,
    };
  }

  // ===== USER =====
  async registerUser(email, password, name, role) {
    // Same rule as the Mongo provider: first user becomes Admin while no active admin exists
    const roleToAssign = (await this.hasActiveAdmin()) ? "Technician" : "Admin";
    const normalizedEmail = this.normalizeEmail(email);

    if ([...this.users.values()].some((u) => u.email === normalizedEmail)) {
      throw new Error("Email already exists");
    }

    const user = {
      id: newId(),
      email: normalizedEmail,
      passwordHash: await bcryptjs.hash(password, 10),
      name,
      role: roleToAssign,
      status: "Active",
      createdAt: new Date(),
      disabledAt: null,
    };
    this.users.set(user.id, user);
    return this.mapUser(user);
  }

  async findUserByEmail(email) {
    const normalized = this.normalizeEmail(email);
    return this.mapUser([...this.users.values()].find((u) => u.email === normalized));
  }

  async verifyPassword(password, hash) {
    return bcryptjs.compare(password, hash);
  }

  async getUserById(id) {
    if (!isId(String(id))) return null;
    return this.mapUser(this.users.get(String(id)));
  }

  async updateUser(userId, updates) {
    const user = this.users.get(String(userId));
    if (!user) return null;
    Object.assign(user, updates);

    // business rule: revoke API keys of disabled users
    if (user.status === "Disabled") {
      for (const key of this.apiKeys.values()) {
        if (key.userId === user.id) key.revoked = true;
      }
    }
    return this.mapUser(user);
  }

  async revokeOwnedApiKeys(userId) {
    for (const [id, key] of this.apiKeys) {
      if (key.userId === String(userId)) this.apiKeys.delete(id);
    }
  }

  async getAllUsers() {
    return [...this.users.values()].map((u) => this.mapUser(u));
  }

  async hasActiveAdmin() {
    return [...this.users.values()].some((u) => u.role === "Admin" && u.status === "Active");
  }

  async findActiveAction(itemId, action) {
    const latest = [...this.histories.values()]
      .filter((h) => h.itemId === String(itemId))
      .sort(byNewest)[0];
    return latest?.action === action && latest?.returnedAt === null;
  }

  // ===== ITEMS =====
  async getItems() {
    return [...this.items.values()].map((i) => this.withImage(i));
  }

  async getItemById(id) {
    if (!isId(String(id))) return null;
    return this.withImage(this.items.get(String(id)));
  }

  async getItemBySerial(serial) {
    return this.withImage([...this.items.values()].find((i) => i.serial === serial));
  }

  async createItem(data) {
    if ([...this.items.values()].some((i) => i.serial === data.serial)) {
      throw new Error(`Duplicate serial: ${data.serial}`);
    }
    const item = {
      status: "Available",
      currentOwner: null,
      ...castItem(data),
      id: newId(),
    };
    this.items.set(item.id, item);
    return this.mapItem(item);
  }

  async updateItem(id, data) {
    const item = this.items.get(String(id));
    if (!item) return null;
    if (data.serial && data.serial !== item.serial &&
        [...this.items.values()].some((i) => i.serial === data.serial)) {
      throw new Error(`Duplicate serial: ${data.serial}`);
    }
    Object.assign(item, castItem(data), { id: item.id });
    return this.mapItem(item);
  }

  // ===== HISTORY =====
  async getItemHistories() {
    return [...this.histories.values()].sort(byNewest).map((h) => this.mapItemHistory(h));
  }

  async getItemHistoryByItemId(itemId) {
    return [...this.histories.values()]
      .filter((h) => h.itemId === String(itemId))
      .sort(byNewest)
      .map((h) => this.mapItemHistory(h));
  }

  async addItemHistory(itemId, data) {
    const history = {
      id: newId(),
      itemId: String(itemId),
      userId: data.userId ? String(data.userId) : null,
      action: data.action,
      duration: toNumber(data.duration),
      referenceLink: data.referenceLink ?? null,
      createdAt: new Date(),
      returnedAt: data.returnedAt ? new Date(data.returnedAt) : null,
    };
    this.histories.set(history.id, history);
    return this.mapItemHistory(history);
  }

  async getUserHistory(userId) {
    return [...this.histories.values()]
      .filter((h) => h.userId === String(userId))
      .sort(byNewest)
      .map((r) => {
        const item = this.items.get(r.itemId);
        return {
          id: r.id,
          userId: r.userId,
          itemId: r.itemId,
          action: r.action,
          duration: r.duration,
          createdAt: r.createdAt,
          referenceLink: r.referenceLink ?? null,
          item: item
            ? {
                id: item.id,
                name: item.name,
                serial: item.serial,
                model: item.model,
                brand: item.brand,
                category: item.category,
                subCategory: item.subCategory,
                status: item.status,
                description: item.description,
                dateAcquired: item.dateAcquired,
                imageAlt: item.imageAlt,
                imageUrl: this.getImageUrl(item.imageName),
              }
            : null,
        };
      });
  }

  // ===== API KEYS =====
  async createApiKey(userId, data) {
    const rawKey = crypto.randomBytes(32).toString("hex");
    const key = {
      id: newId(),
      hashedKey: await bcryptjs.hash(rawKey, 10),
      name: data?.name || "Unnamed Key",
      userId: String(userId),
      createdAt: new Date(),
      revoked: false,
    };
    this.apiKeys.set(key.id, key);
    return { ...this.mapApiKey(key), rawKey };
  }

  async getApiKeys() {
    return [...this.apiKeys.values()].sort(byNewest).map((k) => this.mapApiKey(k));
  }

  async verifyApiKey(key) {
    for (const apiKey of this.apiKeys.values()) {
      if (!apiKey.revoked && (await bcryptjs.compare(key, apiKey.hashedKey))) {
        return this.mapApiKey(apiKey);
      }
    }
    return null;
  }

  async getApiKeyByHash(hashedKey) {
    const key = [...this.apiKeys.values()].find((k) => k.hashedKey === hashedKey && !k.revoked);
    return this.mapApiKey(key);
  }

  async updateApiKey(id, updateData) {
    const key = this.apiKeys.get(String(id));
    if (!key) return null;
    Object.assign(key, updateData, { id: key.id });
    return this.mapApiKey(key);
  }

  // ===== CATEGORIES =====
  insertCategory(name, parentId) {
    if ([...this.categories.values()].some((c) => c.name === name)) {
      throw new Error(`Category already exists: ${name}`);
    }
    const category = { id: newId(), name, parentId: parentId ?? null };
    this.categories.set(category.id, category);
    return category;
  }

  async getAllCategories() {
    return [...this.categories.values()].map((c) => this.mapCategory(c));
  }

  async addCategory(name) {
    return this.mapCategory(this.insertCategory(name, null));
  }

  async addSubCategory(categoryId, name) {
    if (!this.categories.has(String(categoryId))) {
      throw new Error("Parent category not found");
    }
    return this.mapCategory(this.insertCategory(name, String(categoryId)));
  }

  async deleteCategory(categoryId) {
    const category = this.categories.get(String(categoryId));
    if (!category) throw new Error("Category not found");

    if ([...this.items.values()].some((i) => i.category === category.name)) {
      throw new Error("Cannot delete category with items");
    }

    for (const [id, c] of this.categories) {
      if (c.parentId === category.id) this.categories.delete(id);
    }
    this.categories.delete(category.id);
    return this.mapCategory(category);
  }

  async updateSubCategory(subCategoryId, data) {
    const sub = this.categories.get(String(subCategoryId));
    if (!sub) throw new Error("Subcategory not found");

    if (data.name) sub.name = data.name;
    if (data.parentId) {
      if (!this.categories.has(String(data.parentId))) {
        throw new Error("New parent category not found");
      }
      sub.parentId = String(data.parentId);
    }
    return this.mapCategory(sub);
  }
}

module.exports = MemoryProvider;