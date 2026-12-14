// scripts/seed.js
// Resets the local MongoDB database and fills it with the demo data in data/demoData.js.
// Usage: npm run seed
// Refuses to run against anything that isn't a local MongoDB.

require("dotenv").config();
const mongoose = require("mongoose");
const { GridFSBucket } = require("mongodb");
const bcryptjs = require("bcryptjs");

const User = require("../data/models/mongoUserModel");
const Item = require("../data/models/mongoItemsModel");
const ItemHistory = require("../data/models/mongoItemHistoriesModel");
const ApiKey = require("../data/models/mongoAPIkeysModel");
const Category = require("../data/models/mongoCategoryModel");
const demo = require("../data/demoData");

const URI = process.env.MONGO_URI;
const ago = (ms) => new Date(Date.now() - ms);

function assertLocal(uri) {
  if (!uri) throw new Error("MONGO_URI is not set in .env");
  const host = uri.replace(/^mongodb(\+srv)?:\/\//, "").split(/[/?]/)[0].split("@").pop();
  const local = host.split(",").every((h) => /^(localhost|127\.0\.0\.1|mongo)(:\d+)?$/.test(h));
  if (!local) {
    throw new Error(`Refusing to seed a non-local database (${host}). This script wipes data.`);
  }
}

function upload(bucket, filename, buffer, contentType) {
  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(filename, {
      metadata: { contentType, originalName: filename },
    });
    stream.on("finish", () => resolve(stream.id.toString()));
    stream.on("error", reject);
    stream.end(buffer);
  });
}

async function seed() {
  assertLocal(URI);
  await mongoose.connect(URI, { dbName: "inventory_db" });
  const db = mongoose.connection.db;

  console.log("Clearing inventory_db...");
  await db.dropDatabase();
  await Promise.all([User.init(), Item.init(), ItemHistory.init(), ApiKey.init(), Category.init()]);

  // Categories (sub-categories are children via parentId)
  for (const [name, subs] of Object.entries(demo.categories)) {
    const parent = await Category.create({ name, parentId: null });
    await Category.insertMany(subs.map((sub) => ({ name: sub, parentId: parent._id })));
  }

  // Users (same password for all demo accounts)
  const passwordHash = await bcryptjs.hash(demo.DEMO_PASSWORD, 10);
  const userIds = {};
  for (const u of demo.users) {
    const disabled = u.status === "Disabled";
    const doc = await User.create({
      name: u.name,
      email: u.email,
      passwordHash,
      role: u.role,
      status: disabled ? "Disabled" : "Active",
      disabledAt: disabled ? ago(3 * demo.DAY) : null,
      createdAt: ago(60 * demo.DAY),
    });
    userIds[u.key] = doc._id;
  }

  // Items with generated images stored in GridFS, like the app does
  const itemsBucket = new GridFSBucket(db, { bucketName: "items" });
  const itemIds = {};
  for (const [i, it] of demo.items.entries()) {
    const png = await demo.makeImage(it);
    const imageName = await upload(itemsBucket, `${it.serial}.png`, png, "image/png");
    const doc = await Item.create({
      name: it.name,
      serial: it.serial,
      model: it.model,
      brand: it.brand,
      category: it.category,
      subCategory: it.subCategory,
      status: it.status,
      currentOwner: it.owner ? userIds[it.owner] : null,
      dateAcquired: ago((400 - i * 30) * demo.DAY),
      description: `${it.brand} ${it.model}, tagged ${it.serial}.`,
      imageName,
      imageAlt: `${it.name} placeholder image`,
    });
    itemIds[it.serial] = doc._id;
  }

  const history = demo.buildHistory(itemIds, userIds);
  await ItemHistory.insertMany(history);

  console.log("\nSeeded:");
  console.log(`  ${Object.keys(demo.categories).length} categories, ${demo.users.length} users, ${demo.items.length} items, ${history.length} history entries`);
  console.log(`\nLogins (password for all: ${demo.DEMO_PASSWORD})`);
  for (const u of demo.users) console.log(`  ${u.role.padEnd(10)} ${u.email}${u.status ? "  (disabled)" : ""}`);
  console.log("\nNo API keys seeded. Generate one from /keys while logged in as admin.");
}

seed()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());