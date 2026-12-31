import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { TABLES, SETTINGS, SOCIALS, list, settings } from './db.js';
import { rateLimit } from './security.js';

export const BOOKING_TYPES = { service: 'Book a service', consultation: 'Get free consultation', idea: 'Have an idea' };
const STATUSES = ['new', 'confirmed', 'done', 'cancelled'];
const text = (v, max) => String(v ?? '').trim().slice(0, max);

function realDate(s) {
  const d = new Date(`${s}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(+d) && d.toISOString().startsWith(s);
}

export function validateBooking(body, db) {
  const b = {
    type: text(body.type, 20) || 'service', name: text(body.name, 100), email: text(body.email, 200), phone: text(body.phone, 40),
    service: text(body.service, 120), date: text(body.date, 10), message: text(body.message, 4000), coupon: text(body.coupon, 40),
  };
  const errors = {};
  if (!Object.hasOwn(BOOKING_TYPES, b.type)) errors.type = 'Choose what you need.';
  if (!b.name) errors.name = 'Tell us your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) errors.email = 'Enter a valid email address.';
  if (b.type === 'idea') {
    b.date = ''; b.service = '';
    if (!b.message) errors.message = 'Tell us about your idea.';
  } else {
    // One day of slack, because the visitor can be in a time zone behind the server.
    const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    if (!realDate(b.date)) errors.date = 'Pick a date.';
    else if (b.date < yesterday) errors.date = 'Pick a date that has not passed.';
  }
  if (b.type === 'consultation') b.service = '';
  if (b.type === 'service') {
    const found = db.prepare('SELECT name FROM services WHERE slug = ?').get(b.service);
    if (found) b.service = `${found.name} (${b.service})`; else errors.service = 'Choose a service.';
  }
  if (b.coupon && !couponOk(b.coupon, db)) errors.coupon = 'This coupon code is not valid.';
  return { b, errors };
}

function couponOk(code, db) {
  const real = settings(db).coupon_code;
  return Boolean(real) && text(code, 40).toLowerCase() === real.toLowerCase();
}

const IMAGE_TYPES = [
  ['png', (b) => b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))],
  ['jpg', (b) => b.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))],
  ['webp', (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'],
  ['gif', (b) => /^GIF8[79]a/.test(b.toString('latin1', 0, 6))],
];

export function api(db, auth, uploadDir) {
  const r = express.Router();
  r.use(express.json({ limit: '200kb' }));

  for (const t of Object.keys(TABLES)) r.get(`/${t}`, (req, res) => res.json(list(db, t)));

  r.post('/bookings', rateLimit(10, 3600e3), (req, res) => {
    if (req.body?.website) return res.status(201).json({ ok: true }); // honeypot: only bots fill this field
    const { b, errors } = validateBooking(req.body ?? {}, db);
    if (Object.keys(errors).length) return res.status(400).json({ errors });
    const out = db.prepare('INSERT INTO bookings (type,name,email,phone,service,date,message,coupon) VALUES (?,?,?,?,?,?,?,?)')
      .run(b.type, b.name, b.email, b.phone, b.service, b.date, b.message, b.coupon);
    res.status(201).json({ ok: true, id: Number(out.lastInsertRowid) });
  });

  const admin = express.Router();
  r.use('/admin', admin);
  admin.post('/login', rateLimit(10, 15 * 60e3), auth.login);
  admin.post('/logout', auth.logout);
  admin.use(auth.require);

  admin.get('/bookings', (req, res) => res.json(db.prepare('SELECT * FROM bookings ORDER BY id DESC').all()));
  admin.patch('/bookings/:id', (req, res) => {
    if (!STATUSES.includes(req.body?.status)) return res.status(400).json({ error: 'Unknown status.' });
    const { changes } = db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
    res.status(changes ? 200 : 404).json({ ok: Boolean(changes) });
  });

  admin.get('/settings', (req, res) => res.json(settings(db)));
  admin.put('/settings', (req, res) => {
    const values = {};
    for (const key of SETTINGS) {
      if (!(key in (req.body ?? {}))) continue;
      const v = text(req.body[key], 300);
      if (v && key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return res.status(400).json({ error: 'The email address is not valid.' });
      if (v && key !== 'email' && SOCIALS.includes(key) && !/^https?:\/\/\S+$/i.test(v)) return res.status(400).json({ error: `The ${key} link must start with https://` });
      values[key] = v;
    }
    for (const [k, v] of Object.entries(values)) db.prepare('INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(k, v);
    res.json(settings(db));
  });

  admin.post('/upload', express.raw({ type: 'image/*', limit: '8mb' }), (req, res) => {
    const ext = Buffer.isBuffer(req.body) && IMAGE_TYPES.find(([, is]) => is(req.body))?.[0];
    if (!ext) return res.status(400).json({ error: 'Use a PNG, JPG, WebP or GIF image.' });
    const file = `${crypto.randomUUID()}.${ext}`;
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, file), req.body);
    res.status(201).json({ url: `/uploads/${file}` });
  });

  admin.param('table', (req, res, next, t) => (Object.hasOwn(TABLES, t) ? next() : res.status(404).json({ error: 'Not found.' })));
  const clean = (table, body, res) => {
    const row = {};
    for (const c of TABLES[table]) if (c in (body ?? {})) row[c] = c === 'position' ? Math.trunc(Number(body[c])) || 0 : text(body[c], 8000);
    const required = table === 'testimonials' ? 'client_name' : 'name';
    let error = '';
    if (required in row && !row[required]) error = 'The name is required.';
    if ('slug' in row) {
      row.slug = row.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!row.slug) error = 'The web address name (slug) is required.';
    }
    if (row.image && !/^\/uploads\/[\w-]+\.\w+$/.test(row.image)) error = 'Upload the image first.';
    if (error || !Object.keys(row).length) { res.status(400).json({ error: error || 'Nothing to save.' }); return null; }
    return row;
  };
  const save = (res, run) => {
    try { return run(); } catch (e) {
      if (/UNIQUE/.test(e.message)) return res.status(409).json({ error: 'Another item already uses this slug.' });
      if (/NOT NULL/.test(e.message)) return res.status(400).json({ error: 'Name and slug are required.' });
      throw e;
    }
  };
  admin.post('/:table', (req, res) => {
    const { table } = req.params, row = clean(table, req.body, res);
    if (row) save(res, () => {
      const cols = Object.keys(row);
      const out = db.prepare(`INSERT INTO ${table} (${cols}) VALUES (${cols.map(() => '?')})`).run(...Object.values(row));
      res.status(201).json({ id: Number(out.lastInsertRowid) });
    });
  });
  admin.put('/:table/:id', (req, res) => {
    const { table, id } = req.params, row = clean(table, req.body, res);
    if (row) save(res, () => {
      const { changes } = db.prepare(`UPDATE ${table} SET ${Object.keys(row).map((c) => `${c} = ?`)} WHERE id = ?`).run(...Object.values(row), id);
      res.status(changes ? 200 : 404).json({ ok: Boolean(changes) });
    });
  });
  admin.delete('/:table/:id', (req, res) => {
    const { changes } = db.prepare(`DELETE FROM ${req.params.table} WHERE id = ?`).run(req.params.id);
    res.status(changes ? 200 : 404).json({ ok: Boolean(changes) });
  });

  r.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  return r;
}
