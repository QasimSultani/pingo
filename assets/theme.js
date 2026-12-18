// Light / dark for every Pingo page. Loaded in <head> so the page never flashes the wrong colours.
// Remembers your choice on this device only (localStorage); otherwise follows your phone or computer.
(() => {
  const KEY = 'pingo-theme';
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  const system = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const apply = (t) => {
    root.dataset.theme = t;
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = t === 'dark' ? '#1B1E27' : '#EEF2F8';
    document.querySelectorAll('.theme-btn').forEach((b) => {
      b.setAttribute('aria-pressed', String(t === 'dark'));
      b.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    });
  };
  apply(saved === 'dark' || saved === 'light' ? saved : system());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!saved) apply(system()); });
  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.theme);
    document.querySelectorAll('.theme-btn').forEach((b) => b.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      saved = next;
      try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
      root.classList.add('theme-anim');
      apply(next);
      setTimeout(() => root.classList.remove('theme-anim'), 600);
    }));
  });
})();
