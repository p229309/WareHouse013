import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function headers(req, res, next) {
  res.set({
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
}

// Refuse writes that another website triggers in a visitor's browser.
export function sameOrigin(req, res, next) {
  if (['GET', 'HEAD'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch { /* "null" origin */ }
    if (host !== req.get('host')) return res.status(403).json({ error: 'Cross-site request refused.' });
  }
  next();
}

export function rateLimit(max, windowMs) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
    let h = hits.get(req.ip);
    if (!h || h.until < now) hits.set(req.ip, (h = { n: 0, until: now + windowMs }));
    if (++h.n > max) return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    next();
  };
}

export function adminPassword(dataDir) {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  const file = path.join(dataDir, 'admin-password.txt');
  if (!fs.existsSync(file)) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(file, crypto.randomBytes(9).toString('base64url'), { mode: 0o600 });
  }
  const password = fs.readFileSync(file, 'utf8').trim();
  console.log(`Admin password: ${password}   (saved in ${file})`);
  return password;
}

export function sessions(password, secure) {
  const live = new Map();
  const TTL = 12 * 3600 * 1000;
  const digest = (s) => crypto.createHash('sha256').update(String(s)).digest();
  const token = (req) => /(?:^|;\s*)w013=([\w-]+)/.exec(req.get('cookie') ?? '')?.[1];
  const cookie = { httpOnly: true, sameSite: 'strict', secure, path: '/' };
  return {
    login(req, res) {
      if (!crypto.timingSafeEqual(digest(req.body?.password ?? ''), digest(password))) return res.status(401).json({ error: 'Wrong password.' });
      const id = crypto.randomBytes(32).toString('base64url');
      live.set(id, Date.now() + TTL);
      res.cookie('w013', id, { ...cookie, maxAge: TTL }).json({ ok: true });
    },
    logout(req, res) {
      live.delete(token(req));
      res.clearCookie('w013', cookie).json({ ok: true });
    },
    require(req, res, next) {
      const id = token(req);
      if (!id || !(live.get(id) > Date.now())) { live.delete(id); return res.status(401).json({ error: 'Please log in.' }); }
      next();
    },
  };
}
