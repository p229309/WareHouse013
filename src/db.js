import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const LOREM = 'Design is the bridge between imagination and reality where vision takes shape, and development refines it into something timeless.';
const QUOTE = 'Compact Team of *Engineers, designers, editors, developers, creative directors*. building it the old way, with thought, emotion and craft As *Others hand it to AI*, ask it to check, and ship. *We hand it to people*, As people add the *BRANDS* personality to it\n*YOUR PERSONALITY* .';

// Columns the admin panel may write, per table.
export const TABLES = {
  projects: ['name', 'slug', 'summary', 'body', 'tag', 'image', 'image_name', 'position'],
  services: ['name', 'slug', 'summary', 'body', 'tag', 'image', 'image_name', 'position'],
  testimonials: ['project_name', 'client_name', 'quote', 'position'],
};

export const SOCIALS = ['instagram', 'facebook', 'threads', 'tiktok', 'email', 'linkedin', 'github', 'youtube'];
export const SETTINGS = [...SOCIALS, 'coupon_code', 'easter_egg'];

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  const item = (t) => `CREATE TABLE IF NOT EXISTS ${t} (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
      summary TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', tag TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '', image_name TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL DEFAULT 0);`;
  db.exec(`PRAGMA journal_mode = WAL;
    ${item('projects')} ${item('services')}
    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY, project_name TEXT NOT NULL DEFAULT '', client_name TEXT NOT NULL,
      quote TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY, type TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '', service TEXT NOT NULL DEFAULT '', date TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '', coupon TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')));
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  if (!db.prepare("SELECT 1 FROM settings WHERE key = 'seeded'").get()) seed(db);
  return db;
}

// First start: the same placeholder content the design shows.
function seed(db) {
  db.exec('BEGIN');
  for (const [table, label, count] of [['projects', 'PROJECT', 5], ['services', 'SERVICE', 10]]) {
    const add = db.prepare(`INSERT INTO ${table} (name, slug, summary, body, tag, image_name, position) VALUES (?,?,?,?,?,?,?)`);
    for (let i = 1; i <= count; i++) add.run(`${label} NAME`, `${label.toLowerCase()}-${i}`, LOREM, LOREM, 'PROJECT MVP', 'image name', i);
  }
  const t = db.prepare('INSERT INTO testimonials (project_name, client_name, quote, position) VALUES (?,?,?,?)');
  for (let i = 1; i <= 3; i++) t.run('PROJECT NAME', 'CLIENT NAME', QUOTE, i);
  const s = db.prepare('INSERT INTO settings (key, value) VALUES (?,?)');
  for (const k of SOCIALS) s.run(k, '');
  s.run('coupon_code', 'LOREM');
  s.run('easter_egg', 'IPSUM');
  s.run('seeded', '1');
  db.exec('COMMIT');
}

export const list = (db, table) => db.prepare(`SELECT * FROM ${table} ORDER BY position, id`).all();
export const settings = (db) => Object.fromEntries(db.prepare("SELECT key, value FROM settings WHERE key != 'seeded'").all().map((r) => [r.key, r.value]));
