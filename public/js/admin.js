const app = document.getElementById('admin');
const ITEM = [['name', 'Name'], ['slug', 'Slug (web address)'], ['tag', 'Small label'], ['image_name', 'Image caption'], ['position', 'Order', 'number'], ['image', 'Image', 'image'], ['summary', 'Short text', 'area'], ['body', 'Full text', 'area']];
const FIELDS = {
  projects: ITEM, services: ITEM,
  testimonials: [['client_name', 'Client name'], ['project_name', 'Project name'], ['position', 'Order', 'number'], ['quote', 'Quote (put *stars* around yellow words)', 'area']],
};
const TABS = ['bookings', 'projects', 'services', 'testimonials', 'settings'];
let tab = 'bookings';

// Builds elements with textContent only, so visitor text can never run as code.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith('on') ? node.addEventListener(k.slice(2), v) : k in node ? (node[k] = v) : node.setAttribute(k, v);
  node.append(...children.filter((c) => c != null));
  return node;
}
async function call(method, url, body, type = 'application/json') {
  const res = await fetch(`/api${url}`, { method, headers: body ? { 'Content-Type': type } : {}, body: body && type === 'application/json' ? JSON.stringify(body) : body });
  const out = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== '/admin/login') { login(); throw new Error('Please log in.'); }
  if (!res.ok) throw new Error(out.error ?? 'Something went wrong.');
  return out;
}
const status = () => el('p', { className: 'status', role: 'status' });
const attempt = async (line, run, done = 'Saved.') => { line.textContent = 'Working...'; try { await run(); line.textContent = done; } catch (e) { line.textContent = e.message; } };

function login() {
  const line = status(), input = el('input', { type: 'password', id: 'pw', autocomplete: 'current-password' });
  app.replaceChildren(el('form', { className: 'panel box line-y', onsubmit: (e) => { e.preventDefault(); attempt(line, async () => { await call('POST', '/admin/login', { password: input.value }); await show(); }, ''); } },
    el('div', { className: 'row' }, el('label', { htmlFor: 'pw' }, 'Password', input)), el('button', { className: 'btn main' }, 'LOG IN'), line));
  input.focus();
}

function bookingPanel(b) {
  const line = status();
  const select = el('select', { onchange: () => attempt(line, () => call('PATCH', `/admin/bookings/${b.id}`, { status: select.value })) }, ...['new', 'confirmed', 'done', 'cancelled'].map((s) => el('option', { value: s, selected: s === b.status }, s)));
  const facts = [b.type, b.service, b.date && `for ${b.date}`, b.phone, b.coupon && `coupon ${b.coupon}`].filter(Boolean).join(' / ');
  return el('div', { className: 'panel box line-g' }, el('h2', {}, b.name), el('p', {}, el('a', { href: `mailto:${b.email}` }, b.email)), el('p', {}, facts), el('pre', {}, b.message),
    el('p', {}, `Received ${new Date(b.created_at).toLocaleString()}`), el('div', { className: 'row' }, el('label', {}, 'Status', select)), line);
}

function editor(table, item) {
  const line = status(), values = { ...item }, isNew = !item.id;
  const inputs = FIELDS[table].map(([key, label, kind]) => {
    if (kind === 'image') {
      const thumb = el('img', { className: 'thumb', src: values.image || '', alt: '', hidden: !values.image });
      const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', onchange: () => file.files[0] && attempt(line, async () => {
        values.image = (await call('POST', '/admin/upload', file.files[0], file.files[0].type)).url; thumb.src = values.image; thumb.hidden = false;
      }, 'Image uploaded. Press save to use it.') });
      const clear = el('button', { type: 'button', className: 'btn', onclick: () => { values.image = ''; file.value = ''; thumb.hidden = true; } }, 'REMOVE IMAGE');
      return el('div', {}, el('label', {}, label, file), thumb, clear);
    }
    const input = el(kind === 'area' ? 'textarea' : 'input', { value: values[key] ?? '', oninput: () => { values[key] = input.value; } });
    if (kind === 'area') input.rows = 4; else input.type = kind ?? 'text';
    return el('label', {}, label, input);
  });
  const { id, ...rest } = values;
  return el('form', { className: 'panel box line-g', onsubmit: (e) => { e.preventDefault(); attempt(line, async () => {
    const { id: _, ...body } = values;
    if (isNew) { await call('POST', `/admin/${table}`, body); await show(); } else await call('PUT', `/admin/${table}/${item.id}`, body);
  }); } }, el('h2', {}, isNew ? 'Add new' : rest.name ?? rest.client_name), el('div', { className: 'row' }, ...inputs), el('div', { className: 'tabs' }, el('button', { className: 'btn main' }, 'SAVE'),
    isNew ? null : el('button', { type: 'button', className: 'btn', onclick: (e) => {
      const b = e.currentTarget;
      if (b.dataset.sure) attempt(line, async () => { await call('DELETE', `/admin/${table}/${item.id}`); await show(); });
      else { b.dataset.sure = '1'; b.textContent = 'PRESS AGAIN TO DELETE'; }
    } }, 'DELETE')), line);
}

function settingsPanel(s) {
  const line = status(), values = { ...s };
  const labels = { coupon_code: 'Coupon code', easter_egg: 'Easter egg word', email: 'email address' };
  return el('form', { className: 'panel box line-g', onsubmit: (e) => { e.preventDefault(); attempt(line, () => call('PUT', '/admin/settings', values)); } }, el('h2', {}, 'Social links and codes'),
    el('div', { className: 'row' }, ...Object.keys(s).sort().map((k) => { const i = el('input', { value: s[k], oninput: () => { values[k] = i.value; } }); return el('label', {}, labels[k] ?? `${k} link`, i); })),
    el('button', { className: 'btn main' }, 'SAVE'), line);
}

async function show() {
  const data = await call('GET', tab === 'bookings' || tab === 'settings' ? `/admin/${tab}` : `/${tab}`);
  const tabs = el('div', { className: 'tabs' }, ...TABS.map((t) => { const b = el('button', { className: 'btn', onclick: () => { tab = t; show(); } }, t.toUpperCase()); b.setAttribute('aria-pressed', t === tab); return b; }),
    el('button', { className: 'btn', onclick: async () => { await call('POST', '/admin/logout'); login(); } }, 'LOG OUT'));
  const body = tab === 'bookings' ? (data.length ? data.map(bookingPanel) : [el('p', {}, 'No bookings yet.')]) : tab === 'settings' ? [settingsPanel(data)] : [...data.map((d) => editor(tab, d)), editor(tab, { position: data.length + 1 })];
  app.replaceChildren(tabs, ...body);
}
call('GET', '/admin/bookings').then(show, () => {});
