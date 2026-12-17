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

  /* Jaipur clock and sun times, worked out locally (no API). Minutes are counted in IST, UTC+5:30. */
  const LAT = 26.9124, LON = 75.7873;
  const ist = new Date(Date.now() + 330 * 6e4); // read with getUTC*() to get Jaipur wall time
  const sun = (() => {
    const rad = Math.PI / 180;
    const doy = (Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - Date.UTC(ist.getUTCFullYear(), 0, 0)) / 864e5;
    const g = (2 * Math.PI / 365) * (doy - 1);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(dec)) - Math.tan(LAT * rad) * Math.tan(dec)) / rad;
    const at = (h) => Math.round(720 - 4 * (LON + h) - eq + 330);
    return { rise: at(ha), set: at(-ha) };
  })();
  const nowMin = () => { const d = new Date(Date.now() + 330 * 6e4); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const clock = (m) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m % 1440 < 720 ? 'am' : 'pm'}`;
  const phase = () => {
    const m = nowMin();
    if (m >= sun.rise - 40 && m < sun.rise + 120) return 'dawn';
    if (m >= sun.rise + 120 && m < sun.set - 75) return 'noon';
    if (m >= sun.set - 75 && m < sun.set + 35) return 'sunset';
    return 'night';
  };

  const now = $('#now');
  if (now) {
    const tip = () => {
      const m = nowMin(), { rise, set } = sun;
      if (m < rise - 40) return ['The old city is asleep.', `Be opposite Hawa Mahal for sunrise at ${clock(rise)}.`];
      if (m < rise + 75) return ['Go to Hawa Mahal.', 'The facade catches its best light right now, and the street is still quiet.'];
      if (m < 660) return ['Head for Amer Fort.', 'Mornings are cooler and you can beat most of the tour buses.'];
      if (m < 780) return ['Try Jantar Mantar.', 'The shadows on the giant sundial are sharpest around noon.'];
      if (m < set - 100) return ['Stay in the shade.', 'A good time for the City Palace museum, or a long lunch on MI Road.'];
      if (m < set + 10) return ['Get up to Nahargarh.', `The sun sets at ${clock(set)}. Jal Mahal is the easy option if you are short on time.`];
      if (m < 1320) return ['Time to eat.', 'See Albert Hall lit up, then try laal maas or a Rajasthani thali.'];
      return ['Call it a night.', 'Sunrise at Hawa Mahal is worth the early alarm.'];
    };
    const draw = () => {
      const [a, b] = tip();
      $('#nowtime').textContent = clock(nowMin());
      $('#nowtip').innerHTML = `<b>${a}</b> ${b}`;
    };
    $('#sunrise').textContent = clock(sun.rise);
    $('#golden').textContent = `from ${clock(sun.set - 60)}`;
    $('#sunset').textContent = clock(sun.set);
    draw(); now.hidden = false;
    setInterval(draw, 20000);
  }

  /* ticket calculator. Prices per person: [Indian adult, Indian student, international adult, international student].
     The same numbers appear on the place cards in index.html and in jaipur-monument-timings-tickets/. */
  const calc = $('#calc');
  if (calc) {
    const PRICE = { amer: [200, 100, 1000, 500], hawa: [100, 50, 600, 300], jantar: [100, 50, 600, 300], nahar: [100, 50, 600, 300], albert: [100, 50, 600, 300], city: [400, 200, 1200, 600] };
    const COMBO = [550, 180, 1700, 800]; // two-day composite: every state monument, not City Palace
    const inr = (n) => '₹' + n.toLocaleString('en-IN');
    const update = () => {
      const who = +$('input[name=who]:checked', calc).value;
      $$('[data-price]', calc).forEach((b) => { b.textContent = inr(PRICE[b.dataset.price][who]); });
      const picked = $$('input[name=m]:checked', calc).map((i) => ({ k: i.value, n: i.nextElementSibling.textContent, p: PRICE[i.value][who] }));
      const state = picked.filter((x) => x.k !== 'city'), city = picked.find((x) => x.k === 'city');
      const single = state.reduce((s, x) => s + x.p, 0), combo = state.length > 0 && COMBO[who] < single;
      const lines = [...(combo ? [{ n: 'Composite ticket, 2 days', p: COMBO[who] }] : state), ...(city ? [city] : [])];
      $('#calctotal').textContent = inr(lines.reduce((s, x) => s + x.p, 0));
      $('#calclines').innerHTML = lines.map((x) => `<li><span>${x.n}</span><b>${inr(x.p)}</b></li>`).join('');
      $('#calcmsg').textContent = !picked.length ? 'Pick at least one place to see a price.'
        : combo ? `Buy the composite ticket. It covers ${state.length} of your picks and saves ${inr(single - COMBO[who])}.`
        : state.length ? `Buy single tickets. The ${inr(COMBO[who])} composite ticket would cost more for this plan.`
        : 'City Palace is privately run and is never part of the state composite ticket.';
    };
    calc.addEventListener('change', update);
    calc.addEventListener('submit', (e) => e.preventDefault());
    update();
  }

  /* month guide: opens on the current month in Jaipur */
  const months = $$('[data-month]');
  if (months.length) {
    const TIPS = [
      ['January', 'Cold mornings, sunny days. Kites fill the sky on 14 January, and the Literature Festival draws big crowds mid-month, so book hotels early.'],
      ['February', 'The most comfortable month. Warm days, cool evenings and almost no rain.'],
      ['March', 'Warming up fast. Holi usually falls this month, and monuments close on the main day.'],
      ['April', 'Hot by noon. Start at opening time and keep afternoons for museums.'],
      ['May', 'The hottest month. Sightsee before 10 am, rest until evening, and look for lower hotel rates.'],
      ['June', 'Still very hot, with the first storms late in the month.'],
      ['July', 'The monsoon arrives. Green hills, dramatic skies and short heavy showers.'],
      ['August', 'The wettest month. Teej brings processions and the best ghewar of the year.'],
      ['September', 'Rain fades and crowds are thin. Humid, but good value.'],
      ['October', 'Clear skies and pleasant nights. The busy season begins.'],
      ['November', 'Ideal weather, with Diwali lights in the bazaars when it falls in late October or November.'],
      ['December', 'Crisp and sunny. Very busy from Christmas to New Year, so book ahead and pack a jacket.'],
    ];
    const pick = (i) => {
      months.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.month === i)));
      $('#monthtip').innerHTML = `<b>${TIPS[i][0]}.</b> ${TIPS[i][1]}`;
    };
    months.forEach((b) => b.addEventListener('click', () => pick(+b.dataset.month)));
    pick(ist.getUTCMonth());
  }

  /* share: native sheet on phones, copied link elsewhere */
  $$('[data-share]').forEach((b) => {
    const label = $('span', b), text = label.textContent;
    b.addEventListener('click', async () => {
      const url = location.origin + location.pathname + b.dataset.share;
      try {
        if (navigator.share) { await navigator.share({ title: document.title, url }); return; }
        await navigator.clipboard.writeText(url);
        label.textContent = 'Link copied';
      } catch (err) {
        if (err.name === 'AbortError') return;
        label.textContent = 'Could not copy the link';
      }
      setTimeout(() => { label.textContent = text; }, 2200);
    });
  });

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
    set(phase());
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
  // shared links such as #day-2 open the right tab
  const fromHash = () => { const t = tabs.find((x) => '#' + x.getAttribute('aria-controls') === location.hash); if (t) { show(t); $('#plan').scrollIntoView(); } };
  window.addEventListener('hashchange', fromHash);
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); show(tabs[(i + k + tabs.length) % tabs.length], true); }
      else if (e.key === 'Home') { e.preventDefault(); show(tabs[0], true); }
      else if (e.key === 'End') { e.preventDefault(); show(tabs[tabs.length - 1], true); }
    });
  });

  fromHash();

  /* newsletter: the section stays hidden until ENDPOINT is set to a form service (Formspree, Buttondown, etc.) */
  const ENDPOINT = '';
  const form = $('#letterform'), msg = $('#formmsg'), email = $('#email');
  if (form && ENDPOINT) {
    $('#letter').hidden = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.className = 'form-msg';
      if (!email.validity.valid || !email.value.trim()) { msg.classList.add('err'); msg.textContent = 'Please enter a valid email address.'; email.focus(); return; }
      try {
        const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: email.value.trim() }) });
        if (!res.ok) throw new Error(res.status);
        msg.textContent = 'You are on the list. Thank you!'; form.reset();
      } catch { msg.classList.add('err'); msg.textContent = 'Something went wrong. Please try again.'; }
    });
  }

  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
