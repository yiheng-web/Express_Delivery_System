import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'data.json');

// Tables: users, packages, proxyOrders, sendOrders, notices
const DEFAULT_DATA = {
  users: [],
  packages: [],
  proxyOrders: [],
  sendOrders: [],
  notices: [],
};

let data = null;

function load() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    data = JSON.parse(raw);
  } catch {
    data = JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
  return data;
}

function save() {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// --- Generic query helpers ---

export function all(table, filter = {}) {
  load();
  let rows = data[table] || [];
  for (const [key, val] of Object.entries(filter)) {
    if (val !== undefined && val !== null) {
      rows = rows.filter((r) => r[key] === val);
    }
  }
  return rows;
}

export function get(table, filter) {
  load();
  return (data[table] || []).find((r) =>
    Object.entries(filter).every(([k, v]) => r[k] === v)
  ) || null;
}

export function insert(table, row) {
  load();
  if (!data[table]) data[table] = [];
  data[table].push(row);
  save();
  return row;
}

export function update(table, filter, patch) {
  load();
  const rows = data[table] || [];
  let count = 0;
  for (const r of rows) {
    if (Object.entries(filter).every(([k, v]) => r[k] === v)) {
      Object.assign(r, patch);
      count++;
    }
  }
  if (count > 0) save();
  return count;
}

export function remove(table, filter) {
  load();
  const before = (data[table] || []).length;
  data[table] = (data[table] || []).filter((r) =>
    !Object.entries(filter).every(([k, v]) => r[k] === v)
  );
  const removed = before - data[table].length;
  if (removed > 0) save();
  return removed;
}

export function query(table, predicate) {
  load();
  return (data[table] || []).filter(predicate);
}

// --- Seed initial data ---

export function seed(initialData) {
  data = JSON.parse(JSON.stringify(initialData));
  save();
  console.log('✅ Database seeded successfully!');
  console.log('   Users:', data.users.length);
  console.log('   Packages:', data.packages.length);
  console.log('   Proxy Orders:', data.proxyOrders.length);
  console.log('   Notices:', data.notices.length);
}
