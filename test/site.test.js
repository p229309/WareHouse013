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
