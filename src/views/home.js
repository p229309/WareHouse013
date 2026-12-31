import { at, barcode, card, esc, footer, layout, rich } from './parts.js';

const LABEL1 = '013U 400-1 / 40FT', LABEL4 = '013U 400-4 / 40FT x2 HIGH';
const label = (text, x, y = 10) => `<i class="label" aria-hidden="true" style="${at(x, y)}">${text}</i>`;
const art = (name, x, y, w, h, cls = '') => `<img class="abs art ${cls}" src="/assets/${name}" alt="" loading="lazy" style="${at(x, y, w, h)}">`;
const stray = (x, y) => `<i class="stray" aria-hidden="true" style="${at(x, y)}"></i>`;

// Section heading: a container with a big yellow first letter.
// cx, tx and ty are offsets inside the container.
function heading({ no, nx, ny, nw, id, x, y, w, corners, cap, cw, cx, cy, tx, ty, lines, lx }) {
  return `<img class="abs number" src="/assets/n${no}.webp" alt="" style="${at(nx, ny, nw, 166)}">
  <div class="abs heading box olive ${corners} reveal" style="${at(x, y, w, 294)}"${id ? ` id="${id}"` : ''}>
    ${label(LABEL1, lx)}
    <h2 aria-label="${cap}${lines.join(' ')}"><img src="/assets/cap-${cap.toLowerCase()}.svg" alt="" style="${at(cx, cy, cw, 183)}"><span aria-hidden="true" style="${at(tx, ty)}">${lines.join('<br>')}</span></h2>
  </div>`;
}

const PROJECT_AT = [[265, 2262], [643, 2260], [1021, 2141], [639, 2730], [1018, 2614]];
const SERVICE_AT = [[328, 6915], [691, 6862], [1052, 6975], [139, 7390], [522, 7394], [905, 7446]];

const STEPS = [
  [424, 4469, '01', 'DISCOVERY', 'DIRECTION', 'Every project starts with a spark. We listen, question and shape the raw thought into one clear direction.'],
  [736, 4560, '02', 'CONCEPT', 'CRAFT', 'Goals, audience, scope, budget, timeline. We define what the project must do before anyone designs a thing.'],
  [1061, 4678, '03', 'SCOPE', 'STRATEGY', 'Where the idea gets its point of view. Structure, type, color and motion, all driven by why it exists.'],
  [881, 4915, '04', 'ENGINEERING', 'PRODUCTION', 'Clean, fast, accessible code and finished assets. Every container assembled to spec and built to last.'],
  [572, 4999, '05', 'QUALITY', 'ASSURANCE', 'Devices, browsers, speed, edge cases, real users. We break it on purpose so your audience never can.'],
  [292, 4820, '06', 'LAUNCH', 'LONGEVITY', 'Launch day is the start. We ship it live, monitor it, update it and keep it sharp long after delivery.'],
];

// name, label, icon box inside the tile (x, y, w, h)
const SOCIAL_TILES = [
  ['instagram', 'INSTAGRAM', 24, 15, 80, 80], ['facebook', 'FACEBOOK', 48, 28, 32, 64], ['threads', 'THREADS', 36, 28, 55, 64], ['tiktok', 'TIKTOK', 35, 25, 59, 68],
  ['email', 'EMAIL', 25, 33, 78, 50], ['linkedin', 'LINKEDIN', 30, 25, 68, 65], ['github', 'GITHUB', 36, 27, 55, 58], ['youtube', 'YOUTUBE', 24, 21, 80, 66],
];
const SOCIAL_Y = [10104, 10104, 10104, 10105, 10106, 10107, 10108, 10109];

function socials(s) {
  return SOCIAL_TILES.map(([key, name, x, y, w, h], i) => {
    const url = s[key] ? (key === 'email' ? `mailto:${s[key]}` : s[key]) : '#socials';
    const inner = `<i class="icon" style="${at(x, y, w, h)};--icon:url(/assets/s-${key}.svg)"></i><span>${name}</span>`;
    const style = `style="${at(132 + i * 150, SOCIAL_Y[i], 127, 119)}"`;
    const target = s[key] && key !== 'email' ? ' target="_blank" rel="noopener"' : '';
    return `<a class="abs social" ${style} href="${esc(url)}"${target}>${inner}</a>`;
  }).join('');
}

export function home({ projects, services, testimonials, settings }) {
  const more = Math.max(0, services.length - SERVICE_AT.length);
  const body = `<main>
<section class="s-hero">
  <video class="abs hero" autoplay muted loop playsinline preload="metadata" poster="/assets/hero.webp" aria-hidden="true" style="${at(103, 310, 1268, 569)}">
    <source src="/assets/hero.mp4" type="video/mp4">
    <img src="/assets/hero.webp" alt="Exploded view of a warehouse full of shipping containers">
  </video>
  <h1 class="abs title" style="${at(116, 134, 1200, 162)}"><img src="/assets/title.svg" alt="Warehouse 013"></h1>
</section>

<section class="s-about">
  ${heading({ no: '01', nx: 108, ny: 1030, nw: 144, id: 'about', x: 294, y: 963, w: 1077, corners: 'tl', cap: 'W', cw: 154, cx: 39, cy: 62, tx: 201, ty: 63, lines: ['HO ARE', 'E'], lx: 315 })}
  ${stray(901, 962)}${stray(294, 1197)}
  <div class="abs about box line-y tl tr bl br" style="${at(291, 1277, 821, 216)}">
    <i class="count" aria-hidden="true">03 / 05</i>${label(LABEL4, 279)}
    <p>Compact Team of <em>Engineers, designers, editors, developers, creative directors.</em> building it&nbsp; the old way, with thought, emotion and craft As <em>Others hand it to AI,</em> ask it to check, and ship. <em>We hand it to people</em>, As people add the <em>BRANDS</em> personality to it<br>( <em>YOUR PERSONALITY</em> ).</p>
  </div>
  <a class="abs cta box yellow tl tr bl br" href="/booking" style="${at(1125, 1278, 246, 275)};--fs:47;--lh:55;--tx:15;--ty:13">
    <b>BOOK<br>NOW</b>${barcode(141, 232)}</a>
  ${art('crane-1.svg', 582, 1551, 474, 259)}
</section>

<section class="s-work" id="work">
  ${stray(104, 1786)}
  ${heading({ no: '02', nx: 1171, ny: 1922, nw: 193, x: 105, y: 1816, w: 1010, corners: 'tl tr bl br', cap: 'W', cw: 154, cx: 485, cy: 56, tx: 653, ty: 57, lines: ['HAT HAVE', 'E DONE'], lx: 315 })}
  <div class="abs bar right box olive tl tr bl br" style="${at(167, 2142, 823, 100)}">${label(LABEL1, 315)}<h3>PROJECTS</h3></div>
  ${projects.slice(0, PROJECT_AT.length).map((p, i) => card(p, 'work', ...PROJECT_AT[i])).join('')}
  ${art('crane-2.svg', 162, 2732, 452, 292)}
  <a class="abs cta box yellow" href="/work" style="${at(167, 3028, 441, 415)};--fs:65;--lh:77;--tx:15;--ty:14">
    ${label(LABEL1, 315)}<b>PROJECTS<br>CONTAINER</b>${barcode(320, 364)}</a>
  ${art('crane-3.svg', 796, 3202, 589, 630)}
</section>

<section class="s-how">
  ${heading({ no: '03', nx: 114, ny: 3671, nw: 182, x: 108, y: 3854, w: 1001, corners: 'tl tr br', cap: 'H', cw: 95, cx: 39, cy: 62, tx: 146, ty: 63, lines: ['OW WE', 'DO IT'], lx: 315 })}
  <div class="abs bar box olive tl tr bl br" style="${at(539, 4161, 823, 100)}">${label(LABEL1, 315)}<h3>WORK FLOW</h3></div>
  ${art('crane-4.svg', 125, 4268, 1112, 1062, 'crane')}
  <ol class="steps">${STEPS.map(([x, y, n, a, b, t]) => `<li class="abs step tl tr bl" style="${at(x, y, 239, 196)}"><span class="step-hanger" aria-hidden="true"></span><h3 class="yellow">${n} <span>${a}</span> ’N<br>${b}</h3><p>${t}</p></li>`).join('')}</ol>
</section>

<section class="s-words">
  <div class="abs bar right white box olive" style="${at(98, 5328, 950, 153)}"><h3>TESTIMONIALS</h3></div>
  ${heading({ no: '04', nx: 1112, ny: 5339, nw: 194, x: 354, y: 5510, w: 1001, corners: 'tl tr br', cap: 'W', cw: 154, cx: 39, cy: 62, tx: 207, ty: 63, lines: ['ORD OF', 'OTHERS'], lx: 315 })}
  <div class="abs quotes" tabindex="0" role="region" aria-label="Testimonials" style="${at(0, 5855, 1440, 240)}"><div class="track"><div class="quote-set">
    ${testimonials.map((t) => `<figure class="quote box line-y tl bl"><i class="count">${esc(t.project_name)}</i>${label(LABEL4, 279)}<figcaption>${esc(t.client_name)}</figcaption><blockquote>${rich(t.quote)}</blockquote></figure>`).join('')}
  </div></div></div>
  ${art('rack.svg', 167, 6099, 1145, 120, 'wide-only')}
</section>

<section class="s-services" id="services">
  ${heading({ no: '05', nx: 108, ny: 6349, nw: 186, x: 112, y: 6538, w: 1001, corners: 'tl tr br', cap: 'W', cw: 154, cx: 39, cy: 62, tx: 207, ty: 63, lines: ['HAT CAN', 'E DO'], lx: 315 })}
  ${art('crane-5.svg', 992, 6335, 353, 649, 'wide-only')}
  ${services.slice(0, SERVICE_AT.length).map((s, i) => card(s, 'services', ...SERVICE_AT[i])).join('')}
  <a class="abs cta box yellow" href="/services" style="${at(107, 7878, 308, 415)};--fs:65;--lh:77;--tx:15;--ty:14">
    <b>VIEW<br>MORE</b>${more ? `<strong>+${more}</strong>` : ''}${barcode(194, 360)}</a>
</section>

<section class="s-signature">
  <img class="abs number" src="/assets/n06.webp" alt="" style="${at(1109, 8276, 195, 166)}">
  <div class="abs signature box line-y tl" style="${at(182, 8494, 1077, 354)}">${label(LABEL4, 279)}<h2><img src="/assets/signature.webp" alt="Signature" loading="lazy"></h2></div>${stray(182, 8710)}
</section>

<section class="s-start" id="start">
  ${heading({ no: '07', nx: 110, ny: 8976, nw: 188, x: 107, y: 9151, w: 942, corners: 'tl', cap: 'R', cw: 95, cx: 33, cy: 56, tx: 138, ty: 63, lines: ['EADY TO', 'START'], lx: 315 })}
  ${stray(1106, 9152)}${stray(1107, 9444)}
  ${settings.coupon_code ? `<button class="abs code box line-g tl tr br" type="button" data-copy="${esc(settings.coupon_code)}" title="Copy the coupon code" style="${at(1094, 9326, 270, 115)};--tx:9"><small>CUPOON-CODE</small><b>${esc(settings.coupon_code)}</b></button>` : ''}
  <a class="abs cta end box yellow" href="/booking?type=service" style="${at(536, 9462, 234, 195)};--fs:37;--lh:43;--tx:10;--ty:7"><b><span>BOOK</span> A<br>SERVICE</b>${barcode(15, 146)}</a>
  <a class="abs plate box olive tl bl br" href="/booking?type=idea" style="${at(780, 9462, 588, 235)}">${label('013U 400-1 / 35FT', 315)}
    <img src="/assets/or-have-an.svg" alt="Or have an" style="${at(28, 36, 541, 69)}"><img src="/assets/idea.svg" alt="idea" style="${at(424, 151, 145, 69)}"></a>
  ${settings.easter_egg ? `<button class="abs code box line-g tl tr br" type="button" data-egg style="${at(258, 9542, 271, 115)};--tx:16"><small>EASTER-EGG</small><b>${esc(settings.easter_egg)}</b></button>` : ''}
  <a class="abs plate box olive tl bl br" href="/booking?type=service#date" style="${at(147, 9672, 588, 235)}">${label('013U 400-1 / 35FT', 315)}
    <img src="/assets/set-a.svg" alt="Set a" style="${at(16, 36, 177, 69)}"><img src="/assets/date.svg" alt="date" style="${at(18, 151, 158, 69)}"></a>
  <div class="abs note box line-g tl tr br" style="${at(770, 9711, 271, 115)}"><b>WAREHOUSE 013</b><p>Design is the bridge between imagination and reality where vision takes shape, and development refines it into something timeless.</p></div>
  <a class="abs cta end box yellow" href="/booking?type=consultation" style="${at(1064, 9707, 234, 195)};--fs:34.6;--lh:43;--tx:10;--ty:7"><b><span>GET</span> FREE<br>CONSULTATION</b>${barcode(127, 150)}</a>
</section>

<section class="s-socials" id="socials">
  <div class="abs socials-bar box yellow" style="${at(104, 9969, 1261, 110)}"><h2>SOCIALS</h2></div>
  ${socials(settings)}
</section>
</main>
${footer}`;
  return layout({ title: 'Warehouse 013', page: 'home', current: 'home', body });
}
