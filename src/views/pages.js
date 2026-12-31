import { BOOKING_TYPES } from '../api.js';
import { at, card, esc, footer, layout } from './parts.js';

const head = (inner) => `<div class="head box olive tl tr bl br reveal"><i class="label" aria-hidden="true" style="${at(315, 10)}">013U 400-1 / 40FT</i><h1>${inner}</h1></div>`;
const word = (name, label) => `<img src="/assets/nav-${name}.svg" alt="${label}">`;
const paragraphs = (s) => String(s).split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

export function listing(url, items) {
  const title = url === 'work' ? 'Work' : 'Services';
  return layout({
    title: `${title} | Warehouse 013`, page: 'inner', current: url,
    body: `<main>${head(word(url, title))}<div class="grid">${items.map((i) => card(i, url)).join('') || '<p class="empty">This container is empty for now.</p>'}</div></main>${footer}`,
  });
}

export function detail(url, item) {
  const isWork = url === 'work';
  const picture = item.image ? `<img class="photo" src="${esc(item.image)}" alt="${esc(item.image_name)}">` : `<span class="ph">${isWork ? 'Project' : 'Service'}<br>${isWork ? 'Image' : 'Icon'}</span>`;
  const book = isWork ? '/booking' : `/booking?type=service&service=${encodeURIComponent(item.slug)}`;
  return layout({
    title: `${item.name} | Warehouse 013`, description: item.summary, page: 'inner', current: url,
    body: `<main>${head(esc(item.name))}
      <div class="detail"><div class="pic box ${isWork ? 'line-g' : 'line-y'} tl tr">${picture}<small>${esc(item.image_name)}</small></div>
      <div class="text box line-y tl tr bl br"><i class="count">${esc(item.tag)}</i>${paragraphs(item.body || item.summary)}</div>
      <a class="wide box yellow notch" href="${book}"><b>${isWork ? 'BOOK NOW' : 'BOOK A SERVICE'}</b><img src="/assets/arrow.svg" alt=""></a>
      <a class="wide box olive" href="/${url}"><b>${isWork ? 'ALL PROJECTS' : 'ALL SERVICES'}</b></a></div></main>${footer}`,
  });
}

export function booking(query, services) {
  const type = Object.hasOwn(BOOKING_TYPES, String(query.type)) ? query.type : 'service';
  const field = (name, label, control, cls = '') => `<div class="field ${cls}" data-field="${name}"><label for="${name}">${label}</label>${control}<p class="err" id="${name}-err"></p></div>`;
  const input = (name, attrs) => `<input id="${name}" name="${name}" aria-describedby="${name}-err" ${attrs}>`;
  return layout({
    title: 'Booking | Warehouse 013', page: 'inner', current: 'booking',
    body: `<main>${head(word('booking', 'Booking'))}
      <form class="booking box line-y tl tr bl br" id="booking" novalidate data-type="${type}">
        <fieldset class="types"><legend>What do you need?</legend>${Object.entries(BOOKING_TYPES).map(([k, v]) => `<label><input type="radio" name="type" value="${k}"${k === type ? ' checked' : ''}><span>${v}</span></label>`).join('')}</fieldset>
        ${field('name', 'Your name', input('name', 'autocomplete="name" maxlength="100" required'))}
        ${field('email', 'Email', input('email', 'type="email" autocomplete="email" maxlength="200" required'))}
        ${field('phone', 'Phone (optional)', input('phone', 'type="tel" autocomplete="tel" maxlength="40"'))}
        ${field('date', 'Set a date', input('date', 'type="date"'), 'not-idea')}
        ${field('service', 'Service', `<select id="service" name="service" aria-describedby="service-err"><option value="">Choose a service</option>${services.map((s) => `<option value="${esc(s.slug)}"${s.slug === query.service ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select>`, 'only-service')}
        ${field('coupon', 'Coupon code (optional)', input('coupon', 'maxlength="40" autocomplete="off"'))}
        ${field('message', 'Tell us about it', '<textarea id="message" name="message" rows="6" maxlength="4000" aria-describedby="message-err"></textarea>', 'full')}
        <div class="trap" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
        <p class="status full" role="status"></p>
        <button class="wide box yellow full" type="submit"><b>SEND BOOKING</b><img src="/assets/arrow.svg" alt=""></button>
        <noscript>Please turn on JavaScript to send this form.</noscript>
      </form></main>${footer}`,
  });
}

export const message = (title, text) => layout({
  title: `${title} | Warehouse 013`, page: 'inner', current: '',
  body: `<main>${head(esc(title))}<div class="detail"><div class="text box line-y tl tr bl br"><p>${esc(text)}</p></div><a class="wide box yellow notch" href="/"><b>BACK TO HOME</b><img src="/assets/arrow.svg" alt=""></a></div></main>${footer}`,
});

export const admin = () => layout({ title: 'Admin | Warehouse 013', page: 'inner admin', current: '', script: 'admin', body: `<main>${head('ADMIN')}<div id="admin"></div></main>` });
