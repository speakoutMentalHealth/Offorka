(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const theme = $('themeToggle');
  function applyTheme(day) {
    root.dataset.theme = day ? 'day' : '';
    theme.setAttribute('aria-label', day ? 'Switch to dark theme' : 'Switch to light theme');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', day ? '#f5f5f1' : '#0a101b');
    try { localStorage.setItem('offorka-theme', day ? 'day' : 'night'); } catch {}
  }
  let day = false;
  try { day = localStorage.getItem('offorka-theme') === 'day'; } catch {}
  applyTheme(day);
  theme.addEventListener('click', () => applyTheme(root.dataset.theme !== 'day'));
  const toggle = $('menuToggle'), menu = $('mobileMenu');
  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  const dialog = $('assistantDialog'), launcher = $('openAssistant'), question = $('assistantQuestion'), form = $('assistantForm'), messages = $('assistantMessages'), submit = form.querySelector('button[type=submit]');
  launcher.addEventListener('click', () => { dialog.showModal(); question.focus(); });
  $('closeAssistant').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => launcher.focus());
  function addMessage(content, role) {
    const p = document.createElement('p');
    p.className = role;
    p.textContent = content;
    messages.append(p);
    messages.scrollTop = messages.scrollHeight;
    return p;
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const q = question.value.trim();
    if (!q || q.length > 2000 || submit.disabled) return;
    addMessage(q, 'user'); question.value = ''; submit.disabled = true;
    const answer = addMessage('Thinking…', 'assistant');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch('https://us-central1-speaakout-portal.cloudfunctions.net/askJerry', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q}),signal:controller.signal});
      const data = await res.json();
      answer.textContent = res.ok && typeof data.answer === 'string' ? data.answer : 'Jerry+ is temporarily unavailable. Please use the portfolio or contact links.';
    } catch { answer.textContent = 'Jerry+ is temporarily unavailable. Please use the portfolio or contact links.'; }
    finally { clearTimeout(timeout); submit.disabled = false; messages.scrollTop = messages.scrollHeight; }
  });
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
