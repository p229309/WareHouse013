export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// *words* become yellow, line breaks are kept.
export const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');

// Position in the 1440-wide design. CSS turns the numbers into fluid units.
export const at = (x, y, w, h) => `--x:${x};--y:${y}${w ? `;--w:${w}` : ''}${h ? `;--h:${h}` : ''}`;

export const barcode = (x, y) => `<img class="barcode" src="/assets/barcode.svg" alt="" style="${at(x, y, 97, 36)}">`;

const NAV = [['work', '/work', 'Work', 50, 18], ['services', '/services', 'Services', 80, 18], ['home', '/', 'Home', 50, 18], ['about', '/#about', 'About', 54, 18], ['booking', '/booking', 'Booking', 73, 18]];
const NAV_X = [362, 514, 696, 848, 1004];

export const nav = (current) => `<header class="nav"><nav aria-label="Main">${NAV.map(([id, href, label, w, h], i) =>
  `<a href="${href}" style="${at(NAV_X[i], 31, w, h)}"${current === id ? ' aria-current="page"' : ''}><img src="/assets/nav-${id}.svg" alt="${label}"></a>`).join('')}</nav></header>`;

export const footer = `<footer class="foot box line-y tl" style="${at(109, 10284, 1256, 59)}">
  <span>ALL RIGHTS RESERVED BY WAREHOUSE-013</span><span>WAREHOUSE-013</span><a href="#top">BACK TO TOP /\\</a></footer>`;

export function card(item, kind, x, y) {
  const word = kind === 'work' ? 'Project' : 'Service';
  const picture = item.image
    ? `<img class="photo" src="${esc(item.image)}" alt="" loading="lazy">`
    : `<span class="ph" aria-hidden="true">${word}<br>${kind === 'work' ? 'Image' : 'Icon'}</span>`;
  return `<article class="card ${kind} reveal"${x === undefined ? '' : ` style="${at(x, y)}"`}>
    <div class="pic box tl tr">${picture}<small>${esc(item.image_name)}</small></div>
    <div class="info box olive big tl tr bl br"><h3>${esc(item.name)}</h3><p>${esc(item.summary)}</p></div>
    <a class="go box yellow notch" href="/${kind}/${esc(item.slug)}" aria-label="View project: ${esc(item.name)}"><b>VIEW PROJECT</b><small>${esc(item.tag)}</small><img src="/assets/arrow.svg" alt=""></a>
  </article>`;
}

export const layout = ({ title, description = 'Warehouse 013: a compact team of engineers, designers, editors, developers and creative directors.', page, current, body, script = 'site' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#202122">
<link rel="icon" href="/assets/cap-w.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/fragile-bombers.otf" as="font" type="font/otf" crossorigin>
<link rel="stylesheet" href="/css/style.css">
<script src="/js/${script}.js" defer></script>
</head>
<body id="top">
<div class="page ${page}">
${nav(current)}
${body}
</div>
</body>
</html>`;
