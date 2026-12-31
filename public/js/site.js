const root = document.documentElement;
root.classList.add('js');

// Containers slide in once, when they come into view.
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
});
document.querySelectorAll('.reveal').forEach((el) => seen.observe(el));

// Testimonials autoplay continuously, pause for interaction, and loop in either direction.
const quotes = document.querySelector('.quotes');
if (quotes) {
  const track = quotes.querySelector('.track');
  const middle = track.querySelector('.quote-set');
  const cards = [...middle.querySelectorAll('.quote')];
  if (cards.length > 1 && middle.getBoundingClientRect().width > quotes.clientWidth) {
    const before = middle.cloneNode(true), after = middle.cloneNode(true);
    before.setAttribute('aria-hidden', 'true');
    after.setAttribute('aria-hidden', 'true');
    track.prepend(before);
    track.append(after);

    let start = 0, stride = 0, centered = false;
    const center = () => {
      const progress = centered && stride
        ? ((quotes.scrollLeft - start) % stride + stride) % stride / stride
        : 0;
      const viewport = quotes.getBoundingClientRect();
      const first = before.getBoundingClientRect();
      const current = middle.getBoundingClientRect();
      start = current.left - viewport.left + quotes.scrollLeft;
      stride = current.left - first.left;
      if (centered) quotes.scrollLeft = start + progress * stride;
      else {
        const offset = cards.length > 2 && quotes.clientWidth > 820
          ? cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left
          : 0;
        quotes.scrollLeft = start + offset;
        centered = true;
      }
    };
    center();
    quotes.addEventListener('scroll', () => {
      if (quotes.scrollLeft < start) {
        const loopStride = Math.max(1, stride - 4);
        quotes.scrollLeft = start + stride - 2 - ((start - quotes.scrollLeft) % loopStride);
      } else if (quotes.scrollLeft >= start + stride - 1) {
        const overshoot = Math.max(0, quotes.scrollLeft - start - stride);
        const loopStride = Math.max(1, stride - 4);
        quotes.scrollLeft = start + 2 + (overshoot % loopStride);
      }
    }, { passive: true });
    let resizeFrame = 0;
    const scheduleCenter = () => {
      if (!resizeFrame) resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; center(); });
    };
    new ResizeObserver(scheduleCenter).observe(quotes);
    addEventListener('resize', scheduleCenter);

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let hovered = false, focused = false, dragging = false, interacting = false;
    let frame = 0, lastTime = 0, interactionTimer;
    let from = null;
    const paused = () => hovered || focused || dragging || interacting || document.hidden || reducedMotion.matches;
    const animate = (time) => {
      frame = 0;
      if (paused()) { lastTime = 0; return; }
      if (lastTime) quotes.scrollLeft += Math.min(time - lastTime, 50) * 0.026;
      lastTime = time;
      frame = requestAnimationFrame(animate);
    };
    const updateAutoplay = () => {
      if (paused()) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        lastTime = 0;
      } else if (!frame) frame = requestAnimationFrame(animate);
    };
    const pauseAfterInteraction = () => {
      interacting = true;
      clearTimeout(interactionTimer);
      interactionTimer = setTimeout(() => {
        interacting = false;
        updateAutoplay();
      }, 1200);
      updateAutoplay();
    };
    quotes.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') { hovered = true; updateAutoplay(); }
    });
    quotes.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') { hovered = false; updateAutoplay(); }
    });
    quotes.addEventListener('focusin', () => { focused = true; updateAutoplay(); });
    quotes.addEventListener('focusout', (e) => {
      if (!quotes.contains(e.relatedTarget)) { focused = false; updateAutoplay(); }
    });
    quotes.addEventListener('wheel', pauseAfterInteraction, { passive: true });
    quotes.addEventListener('pointerdown', (e) => {
      dragging = true;
      updateAutoplay();
      if (e.pointerType === 'mouse') from = { x: e.clientX, left: quotes.scrollLeft };
    });
    addEventListener('pointermove', (e) => {
      if (from) { e.preventDefault(); quotes.scrollLeft = from.left + from.x - e.clientX; }
    });
    const finishPointer = () => {
      from = null;
      dragging = false;
      pauseAfterInteraction();
    };
    addEventListener('pointerup', finishPointer);
    addEventListener('pointercancel', finishPointer);
    document.addEventListener('visibilitychange', updateAutoplay);
    if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', updateAutoplay);
    else reducedMotion.addListener(updateAutoplay);
    updateAutoplay();
  }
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
