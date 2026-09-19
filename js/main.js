(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* nav: solid background after scrolling + mobile menu */
  const nav = $('#nav'), toggle = $('#navtoggle');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('#navlinks a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); } });

  /* scroll reveal */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    // stagger siblings inside grids
    $$('.places, .food, .craft').forEach((g) => $$(':scope > .reveal', g).forEach((el, i) => el.style.setProperty('--d', `${(i % 3) * 0.09}s`)));
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* hero parallax: far layers drift slower than near ones */
  const hero = $('.hero');
  if (hero && !reduce) {
    let ticking = false;
    const layers = () => $$('.px', hero);
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      if (y > hero.offsetHeight) return;
      layers().forEach((g) => g.setAttribute('transform', `translate(0 ${(y * parseFloat(g.dataset.depth)).toFixed(1)})`));
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  }

  /* golden-hour scene */
  const scene = $('#scene');
  if (scene) {
    const caps = {
      dawn: ['Sunrise', 'Hawa Mahal catches the first light, the streets are quiet and the chai stalls are just opening.'],
      noon: ['Midday', 'Hot and bright. Spend it in a museum, a cool cafe or under a bazaar arcade.'],
      sunset: ['Sunset', 'The hills turn violet, Nahargarh fills up, and Jal Mahal glows on the water.'],
      night: ['Night', 'The old city lights up. Walk Albert Hall, eat late, and watch the forts glow from the road.'],
    };
    const btns = $$('.seg button', scene), cap = $('#scenecap');
    const set = (t) => {
      scene.dataset.time = t;
      btns.forEach((b) => { const on = b.dataset.set === t; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
      cap.innerHTML = `<b>${caps[t][0]}</b>${caps[t][1]}`;
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => set(b.dataset.set));
      b.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!k) return;
        e.preventDefault();
        const n = btns[(i + k + btns.length) % btns.length];
        n.focus(); set(n.dataset.set);
      });
    });
    set(scene.dataset.time);
  }

  /* itinerary tabs */
  const tabs = $$('[role=tab]');
  const show = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab, panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; panel.hidden = !on;
      if (on) $$('li', panel).forEach((li, i) => { li.classList.remove('fresh'); void li.offsetWidth; li.style.setProperty('--i', i); li.classList.add('fresh'); });
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); show(tabs[(i + k + tabs.length) % tabs.length], true); }
      else if (e.key === 'Home') { e.preventDefault(); show(tabs[0], true); }
      else if (e.key === 'End') { e.preventDefault(); show(tabs[tabs.length - 1], true); }
    });
  });

  /* newsletter — no backend yet. Set ENDPOINT to a form service (Formspree, Buttondown, etc.) to go live. */
  const ENDPOINT = '';
  const form = $('#letterform'), msg = $('#formmsg'), email = $('#email');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.className = 'form-msg';
      if (!email.validity.valid || !email.value.trim()) { msg.classList.add('err'); msg.textContent = 'Please enter a valid email address.'; email.focus(); return; }
      if (!ENDPOINT) { msg.textContent = 'Signups open soon. Please check back shortly.'; return; }
      try {
        const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: email.value.trim() }) });
        if (!res.ok) throw new Error(res.status);
        msg.textContent = 'You are on the list. Thank you!'; form.reset();
      } catch { msg.classList.add('err'); msg.textContent = 'Something went wrong. Please try again.'; }
    });
  }

  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
