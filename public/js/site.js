const root = document.documentElement;
root.classList.add('js');

// Containers slide in once, when they come into view.
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
});
document.querySelectorAll('.reveal').forEach((el) => seen.observe(el));

// Testimonials start one card in, like the design, and can be dragged with a mouse.
const quotes = document.querySelector('.quotes');
if (quotes) {
  const cards = quotes.querySelectorAll('.quote');
  if (cards.length > 2 && innerWidth > 820) quotes.scrollLeft = cards[1].offsetLeft - cards[0].offsetLeft;
  let from = null;
  quotes.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') from = { x: e.clientX, left: quotes.scrollLeft }; });
  addEventListener('pointermove', (e) => { if (from) { e.preventDefault(); quotes.scrollLeft = from.left + from.x - e.clientX; } });
  addEventListener('pointerup', () => { from = null; });
}

document.querySelector('[data-copy]')?.addEventListener('click', async (e) => {
  const button = e.currentTarget, small = button.querySelector('small'), before = small.textContent;
  try { await navigator.clipboard.writeText(button.dataset.copy); small.textContent = 'COPIED'; } catch { small.textContent = button.dataset.copy; }
  setTimeout(() => { small.textContent = before; }, 1500);
});

document.querySelector('[data-egg]')?.addEventListener('click', () => {
  root.classList.remove('egg');
  void root.offsetWidth;
  root.classList.add('egg');
  setTimeout(() => root.classList.remove('egg'), 1000);
});

const form = document.getElementById('booking');
if (form) {
  const status = form.querySelector('.status'), button = form.querySelector('button');
  const today = new Date();
  form.date.min = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
  form.addEventListener('change', (e) => { if (e.target.name === 'type') form.dataset.type = e.target.value; });

  const showErrors = (errors) => {
    for (const field of form.querySelectorAll('[data-field]')) {
      const message = errors[field.dataset.field] ?? '';
      field.querySelector('.err').textContent = message;
      field.querySelector('input,select,textarea').setAttribute('aria-invalid', String(Boolean(message)));
    }
    form.querySelector('[aria-invalid=true]')?.focus();
  };
  form.addEventListener('input', (e) => {
    const field = e.target.closest('[data-field]');
    if (field) { field.querySelector('.err').textContent = ''; e.target.setAttribute('aria-invalid', 'false'); }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    button.disabled = true;
    status.textContent = 'Sending...';
    try {
      const res = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const out = await res.json();
      showErrors(out.errors ?? {});
      if (res.ok) { form.reset(); form.dataset.type = form.elements.type.value; status.textContent = 'Received. We will reply to your email.'; } else status.textContent = out.error ?? 'Please check the marked fields.';
    } catch { status.textContent = 'We could not reach the server. Please try again.'; }
    button.disabled = false;
  });
}
