(async () => {
  const out = { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, items: {} };
  const rec = (a) => {
    const t = a.effect.getTiming();
    const kf = a.effect.getKeyframes().map(k => Object.keys(k).filter(p => !['offset','computedOffset','easing','composite'].includes(p)));
    return { kind: a.constructor.name, name: a.animationName || a.transitionProperty, duration: t.duration, easing: t.easing, fill: t.fill, props: [...new Set(kf.flat())] };
  };
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const mk = (html) => { const d = document.createElement('div'); d.innerHTML = html; const e = d.firstElementChild; document.body.append(e); return e; };
  const cs = (el, pseudo) => { const s = getComputedStyle(el, pseudo); return { animationName: s.animationName, animationDuration: s.animationDuration, animationTimingFunction: s.animationTimingFunction, transitionProperty: s.transitionProperty, transitionDuration: s.transitionDuration }; };
  const snap = (el, pseudo) => el.getAnimations({ subtree: false }).concat(pseudo ? document.getAnimations().filter(a => a.effect.pseudoElement === pseudo && a.effect.target === el) : []).map(rec);
  out.rules = [...document.styleSheets].reduce((n, s) => { try { return n + [...s.cssRules].length } catch { return n } }, 0);
  out.token = getComputedStyle(document.documentElement).getPropertyValue('--duration-fade').trim();
  for (const [key, cls] of [['dialog','dialog'],['sheet','sheet'],['drawer','drawer']]) {
    const el = mk(`<dialog class="${cls}"><p>x</p></dialog>`);
    el.showModal();
    await wait(30);
    out.items[key] = { computed: cs(el), backdropComputed: cs(el, '::backdrop'), surface: document.getAnimations().filter(a => a.effect.target === el && !a.effect.pseudoElement).map(rec), backdrop: document.getAnimations().filter(a => a.effect.target === el && a.effect.pseudoElement === '::backdrop').map(rec) };
    if (key === 'dialog') await mkShot('mid-' + key);
    el.close(); el.remove();
  }
  // menu
  const btn = mk('<button>open</button>');
  const menu = mk('<div class="menu" popover="manual"><div class="menu-item">A</div></div>');
  menu.showPopover(); await wait(30);
  out.items.menuOpen = { computed: cs(menu), transform: getComputedStyle(menu).transform, anims: menu.getAnimations().map(rec) };
  menu.hidePopover(); await wait(30);
  out.items.menuClose = { computed: cs(menu), display: getComputedStyle(menu).display, anims: menu.getAnimations().map(rec) };
  await wait(400); out.items.menuClose.displayAfter400ms = getComputedStyle(menu).display;
  // toast
  const toast = mk('<div class="toast"><span class="toast-message">Saved.</span></div>');
  await wait(30);
  out.items.toastIn = { computed: cs(toast), anims: toast.getAnimations().map(rec) };
  await wait(400);
  toast.setAttribute('data-leaving', ''); await wait(30);
  out.items.toastOut = { computed: cs(toast), anims: toast.getAnimations().map(rec) };
  toast.remove();
  // banner
  const b = mk('<div class="banner banner-info banner-live"><div class="banner-body">Hi</div></div>');
  await wait(30);
  out.items.banner = { computed: cs(b), anims: b.getAnimations().map(rec) };
  return JSON.stringify(out);
  async function mkShot() {}
})()
