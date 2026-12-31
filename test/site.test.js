import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/site-app.js';

let base, server, uploadDir, cookie;
before(async () => {
  uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w013-'));
  const { app } = createApp({ dbFile: ':memory:', password: 'secret', uploadDir });
  await new Promise((ok) => { server = app.listen(0, ok); });
  base = `http://localhost:${server.address().port}`;
});
after(() => { server.close(); fs.rmSync(uploadDir, { recursive: true }); });

const send = (method, url, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', cookie: cookie ?? '', ...headers }, body: JSON.stringify(body) });
const future = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
const good = { type: 'service', name: 'Ada', email: 'ada@example.com', service: 'service-1', date: future, coupon: 'lorem' };

test('pages render, unknown pages are 404', async () => {
  for (const url of ['/', '/work', '/work/project-1', '/services', '/services/service-10', '/booking?type=idea', '/admin']) assert.equal((await fetch(base + url)).status, 200, url);
  for (const url of ['/nope', '/work/nope', '/api/nope']) assert.equal((await fetch(base + url)).status, 404, url);
});

test('hero uses a looping video with the existing image as its poster', async () => {
  const html = await (await fetch(base)).text();
  assert.match(html, /<video[^>]*autoplay[^>]*muted[^>]*loop[^>]*playsinline[^>]*poster="\/assets\/hero\.webp"/);
  assert.match(html, /<video[^>]*style="[^"]*--y:310(?:;|")/);
  assert.ok(html.includes('<source src="/assets/hero.mp4" type="video/mp4">'));
  const video = await fetch(`${base}/assets/hero.mp4`);
  assert.equal(video.status, 200);
  assert.match(video.headers.get('content-type'), /video\/mp4/);
  await video.body.cancel();
});

test('testimonials are grouped for the looping carousel', async () => {
  const html = await (await fetch(base)).text();
  assert.ok(html.includes('<div class="track"><div class="quote-set">'));
});

test('social tiles have placeholder links and hover feedback', async () => {
  const html = await (await fetch(base)).text();
  const start = html.indexOf('<section class="s-socials"');
  const end = html.indexOf('</section>', start);
  const socials = html.slice(start, end);
  assert.equal((socials.match(/<a class="abs social"[^>]*href="#socials"/g) ?? []).length, 8);

  const css = fs.readFileSync(new URL('../public/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /a\.social:hover,a\.social:focus-visible\{[^}]*transform:translateY/);
  assert.match(css, /a\.social:hover \.icon,a\.social:focus-visible \.icon\{[^}]*transform:scale/);
});

test('workflow cards keep the crane and hanging lines in mobile markup', async () => {
  const html = await (await fetch(base)).text();
  const workflow = html.slice(html.indexOf('<section class="s-how">'), html.indexOf('<section class="s-words">'));
  assert.ok(workflow.includes('class="abs art crane"'));
  assert.equal((workflow.match(/class="step-hanger"/g) ?? []).length, 6);
});

test('hanging panels sway gently while project cards stay still', () => {
  const css = fs.readFileSync(new URL('../public/css/style.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\.home \.card[^{}]*\{[^}]*animation\s*:/);
  assert.match(css, /\.s-how \.step\{[^}]*animation:workflow-sway 4\.2s/);
  assert.match(css, /@keyframes workflow-sway\{from\{rotate:-0\.6deg\}to\{rotate:0\.6deg\}\}/);

  const origins = new Map([
    ['crane-1.svg', '676.5px 1610px'],
    ['crane-2.svg', '507.69px 2855.96px'],
    ['crane-3.svg', '925.808594px 3361px']
  ]);
  for (const [name, origin] of origins) {
    const svg = fs.readFileSync(new URL(`../public/assets/${name}`, import.meta.url), 'utf8');
    assert.match(svg, /class="sway-panel"/);
    assert.match(svg, /animation:crane-sway/);
    assert.match(svg, /@keyframes crane-sway\{from\{rotate:-0\.6deg\}to\{rotate:0\.6deg\}\}/);
    assert.ok(svg.includes(`transform-origin:${origin}`));
    assert.match(svg, /prefers-reduced-motion:reduce/);
  }
});

test('Inter and Fragile Bombers are configured and served', async () => {
  const css = await (await fetch(`${base}/css/style.css`)).text();
  assert.match(css, /font-family:Inter;src:url\(\/fonts\/inter-latin-400-normal\.woff2\)/);
  assert.match(css, /font-family:FragileBombers;src:url\(\/fonts\/fragile-bombers\.otf\)/);
  assert.equal((await fetch(`${base}/fonts/fragile-bombers.otf`, { method: 'HEAD' })).status, 200);
});

test('booking is validated', async () => {
  assert.equal((await send('POST', '/api/bookings', good)).status, 201);
  const bad = async (change) => Object.keys((await (await send('POST', '/api/bookings', { ...good, ...change })).json()).errors);
  assert.deepEqual(await bad({ name: '', email: 'x' }), ['name', 'email']);
  assert.deepEqual(await bad({ date: '2020-01-01' }), ['date']);
  assert.deepEqual(await bad({ date: '2099-02-31' }), ['date']);
  assert.deepEqual(await bad({ coupon: 'WRONG' }), ['coupon']);
  assert.deepEqual(await bad({ service: 'nope' }), ['service']);
  assert.deepEqual(await bad({ type: 'idea' }), ['message']);
});

test('admin needs a login and refuses other origins', async () => {
  assert.equal((await fetch(`${base}/api/admin/bookings`)).status, 401);
  assert.equal((await send('PUT', '/api/admin/projects/1', { name: 'X' })).status, 401);
  assert.equal((await send('POST', '/api/admin/login', { password: 'no' })).status, 401);
  assert.equal((await send('POST', '/api/admin/login', { password: 'secret' }, { origin: 'https://evil.example' })).status, 403);
  const ok = await send('POST', '/api/admin/login', { password: 'secret' });
  assert.equal(ok.status, 200);
  cookie = ok.headers.get('set-cookie').split(';')[0];
  const rows = await (await fetch(`${base}/api/admin/bookings`, { headers: { cookie } })).json();
  assert.equal(rows.length, 1);
  assert.equal((await send('PATCH', `/api/admin/bookings/${rows[0].id}`, { status: 'confirmed' })).status, 200);

  const { app: anotherApp } = createApp({ dbFile: ':memory:', password: 'secret', uploadDir });
  const anotherServer = await new Promise((ok) => {
    const instance = anotherApp.listen(0, () => ok(instance));
  });
  try {
    const response = await fetch(`http://localhost:${anotherServer.address().port}/api/admin/settings`, { headers: { cookie } });
    assert.equal(response.status, 200);
  } finally {
    await new Promise((ok, fail) => anotherServer.close((err) => err ? fail(err) : ok()));
  }
});

test('content edits reach the site and are escaped', async () => {
  assert.equal((await send('PUT', '/api/admin/projects/1', { name: '<script>x</script>', slug: 'My First!' })).status, 200);
  const html = await (await fetch(`${base}/work/my-first`)).text();
  assert.ok(html.includes('&#60;script&#62;x') && !html.includes('<script>x'));
  assert.equal((await send('PUT', '/api/admin/projects/2', { slug: 'my-first' })).status, 409);
  assert.equal((await send('POST', '/api/admin/services', { name: 'New', slug: 'new' })).status, 201);
  assert.ok((await (await fetch(base)).text()).includes('+5'));
  assert.equal((await send('PUT', '/api/admin/settings', { github: 'javascript:alert(1)' })).status, 400);
  assert.equal((await send('PUT', '/api/admin/settings', { github: 'https://github.com/x' })).status, 200);
  assert.ok((await (await fetch(base)).text()).includes('href="https://github.com/x"'));
});

test('uploads accept only real images', async () => {
  const up = (body) => fetch(`${base}/api/admin/upload`, { method: 'POST', headers: { cookie, 'Content-Type': 'image/png' }, body });
  assert.equal((await up('<svg onload=alert(1)>')).status, 400);
  const res = await up(Buffer.from('89504e470d0a1a0a00', 'hex'));
  assert.equal(res.status, 201);
  const { url } = await res.json();
  assert.equal((await fetch(base + url)).status, 200);
  assert.equal((await send('PUT', '/api/admin/projects/1', { image: url })).status, 200);
});
