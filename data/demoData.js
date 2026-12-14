// data/demoData.js
// Demo data shared by scripts/seed.js (MongoDB) and MemoryProvider (in-memory demo).

const sharp = require("sharp");

const DEMO_PASSWORD = "demo1234";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Matches the categories documented in the README
const categories = {
  Computers: ["Laptop", "Desktop", "Server"],
  Peripherals: ["Monitor", "Keyboard", "Mouse", "Scanner", "Printer"],
};

const users = [
  { key: "admin", name: "Demo Admin", email: "admin@demo.test", role: "Admin" },
  { key: "tech1", name: "Technician One", email: "tech1@demo.test", role: "Technician" },
  { key: "tech2", name: "Technician Two", email: "tech2@demo.test", role: "Technician" },
  { key: "disabled", name: "Disabled Technician", email: "disabled@demo.test", role: "Technician", status: "Disabled" },
];

// owner: user key for items that are currently checked out
const items = [
  { name: "ThinkPad T14", brand: "Lenovo", model: "T14 Gen 4", category: "Computers", subCategory: "Laptop", serial: "LNV-T14-0091", status: "In-Use", owner: "tech1", color: "#2A4A6E" },
  { name: "MacBook Air 13", brand: "Apple", model: "M2", category: "Computers", subCategory: "Laptop", serial: "APL-MBA-2231", status: "Available", color: "#6A6A64" },
  { name: "OptiPlex 7010", brand: "Dell", model: "7010 SFF", category: "Computers", subCategory: "Desktop", serial: "DEL-OPX-7734", status: "Maintenance", color: "#8A5A3C" },
  { name: "UltraSharp 27", brand: "Dell", model: "U2723QE", category: "Peripherals", subCategory: "Monitor", serial: "DEL-U27-1180", status: "In-Use", owner: "tech2", color: "#3C6E5A" },
  { name: "MX Keys", brand: "Logitech", model: "MX Keys S", category: "Peripherals", subCategory: "Keyboard", serial: "LOG-MXK-5502", status: "Available", color: "#4E4E8A" },
  { name: "MX Master 3S", brand: "Logitech", model: "910-006557", category: "Peripherals", subCategory: "Mouse", serial: "LOG-MXM-3310", status: "Available", color: "#7A3C5A" },
  { name: "LaserJet Pro", brand: "HP", model: "M404dn", category: "Peripherals", subCategory: "Printer", serial: "HP-LJP-0420", status: "Available", color: "#2E6E78" },
  { name: "PowerEdge R250", brand: "Dell", model: "R250", category: "Computers", subCategory: "Server", serial: "DEL-PE-8810", status: "Retired", color: "#5A5A30" },
];

// Check-out sessions: [serial, user key, started this long ago (ms), duration (hours), returned?]
// Unreturned sessions must match the In-Use items above.
const sessions = [
  ["APL-MBA-2231", "tech1", 20 * DAY, 48, true],
  ["APL-MBA-2231", "tech2", 9 * DAY, 24, true],
  ["LOG-MXK-5502", "tech2", 14 * DAY, 72, true],
  ["HP-LJP-0420", "tech1", 6 * DAY, 8, true],
  ["LNV-T14-0091", "tech2", 30 * DAY, 120, true],
  ["LNV-T14-0091", "tech1", 2 * DAY, 72, false],
  ["DEL-U27-1180", "tech2", 1 * DAY, 168, false],
];

// Turns sessions into history entries (checkout, plus checkin if returned), oldest first.
// itemIds / userIds map serials / user keys to whatever id type the caller uses.
function buildHistory(itemIds, userIds, now = Date.now()) {
  const history = [];
  for (const [serial, user, startAgo, hours, returned] of sessions) {
    history.push({
      itemId: itemIds[serial],
      userId: userIds[user],
      action: "checkout",
      duration: hours,
      referenceLink: null,
      createdAt: new Date(now - startAgo),
      returnedAt: null,
    });
    if (returned) {
      const back = new Date(now - startAgo + hours * HOUR);
      history.push({
        itemId: itemIds[serial],
        userId: userIds[user],
        action: "checkin",
        duration: null,
        referenceLink: null,
        createdAt: back,
        returnedAt: back,
      });
    }
  }
  return history.sort((a, b) => a.createdAt - b.createdAt);
}

// Placeholder product image: coloured background with the item's name and serial
async function makeImage(item) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
      <rect width="100%" height="100%" fill="${item.color}"/>
      <text x="50%" y="48%" font-family="sans-serif" font-size="56" fill="#ECECE8"
            text-anchor="middle">${item.name}</text>
      <text x="50%" y="60%" font-family="monospace" font-size="28" fill="#ECECE8"
            fill-opacity="0.7" text-anchor="middle">${item.serial}</text>
    </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

module.exports = { DEMO_PASSWORD, HOUR, DAY, categories, users, items, sessions, buildHistory, makeImage };