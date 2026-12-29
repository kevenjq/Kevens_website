/* Runs before the first picture: whoever can see the machines gets their layout at once, so that nothing jumps when the program arrives.
   Without this file, or without JavaScript, the page simply starts as plain words. */
(() => {
  const root = document.documentElement;
  if (!window.WebGL2RenderingContext || !('noModule' in HTMLScriptElement.prototype)) return;
  if (location.hash === '#blueprints') {
    document.querySelector('meta[name=theme-color]').content = '#1d4fb0';
    return root.classList.add('sheet', 'early'); // the plain page, and at once
  }
  root.classList.add('drive', 'early');
  const back = () => root.classList.contains('early') && root.classList.remove('drive', 'early');
  document.addEventListener('readystatechange', () => {
    if (document.readyState !== 'interactive') return;
    const name = location.hash.slice(1),
      page = (name && document.querySelector(`main > section[id="${CSS.escape(name)}"]`)) || document.getElementById('keven'),
      [W, H] = [innerWidth, innerHeight];
    page.classList.add('on');
    root.dataset.gear = page.id;
    document.querySelector('article')?.classList.add('on');
    /* where the words begin: the same rule as share() in src/app.js */
    let top = '44%';
    if (page.id === 'facts') top = H < 600 && W < 620 ? '70%' : '66%';
    else if (page.id === 'skills') top = Math.round(Math.min((H < 640 ? 0.4 : 0.44) * H, 0.56 * W + 82)) + 'px';
    else if (W >= 620) top = page.id === 'experience' ? '44%' : '51%';
    else if (page.id === 'projects') top = `calc(44% + ${H > 500 && H < 760 ? 14 : 40}px)`;
    if (page.id === 'keven' && W < 620) {
      const p = page.querySelector('p:not(.lead, .further)');
      top = Math.round(Math.max(0.36 * H, Math.min(0.48 * H, H - p.offsetTop - p.offsetHeight - 92))) + 'px';
    }
    root.style.setProperty('--split', top);
    root.style.setProperty('--side', page.id === 'facts' && W < 860 ? '50%' : '46%');
  });
  /* if the program does not come, the words stand on the plain page */
  addEventListener('error', e => (e.target.tagName === 'SCRIPT' || e.message) && back(), true);
  setTimeout(back, 15000);
})();
