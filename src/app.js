import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, list, settings } from './db.js';
import { headers, sameOrigin, sessions } from './security.js';
import { api } from './api.js';
import { home } from './views/home.js';
import { listing, detail, booking, message, admin } from './views/pages.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function createApp({ dbFile, password, uploadDir = path.join(root, 'public/uploads'), behindProxy = false }) {
  const db = openDb(dbFile);
  const app = express();
  app.disable('x-powered-by');
  if (behindProxy) app.set('trust proxy', 1);
  app.use(headers, sameOrigin);
  app.use('/uploads', express.static(uploadDir));
  app.use(express.static(path.join(root, 'public'), { index: false }));
  app.use('/api', api(db, sessions(password, behindProxy), uploadDir));

  app.get('/', (req, res) => res.send(home({ projects: list(db, 'projects'), services: list(db, 'services'), testimonials: list(db, 'testimonials'), settings: settings(db) })));
  for (const [url, table] of [['work', 'projects'], ['services', 'services']]) {
    app.get(`/${url}`, (req, res) => res.send(listing(url, list(db, table))));
    app.get(`/${url}/:slug`, (req, res, next) => {
      const item = db.prepare(`SELECT * FROM ${table} WHERE slug = ?`).get(req.params.slug);
      if (!item) return next();
      res.send(detail(url, item));
    });
  }
  app.get('/booking', (req, res) => res.send(booking(req.query, list(db, 'services'))));
  app.get('/admin', (req, res) => res.send(admin()));

  app.use((req, res) => res.status(404).send(message('404', 'This container is not in the warehouse.')));
  app.use((err, req, res, next) => {
    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) console.error(err);
    if (res.headersSent) return next(err);
    const words = status === 413 ? 'That file is too large.' : status === 500 ? 'Something went wrong on our side.' : 'Bad request.';
    if (req.path.startsWith('/api')) return res.status(status).json({ error: words });
    res.status(status).send(message(String(status), words));
  });
  return { app, db };
}
