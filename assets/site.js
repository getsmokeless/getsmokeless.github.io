// Smokeless web sitesi. Bağımlılık yok, istek yok, kayıt yok: her şey bu sayfada.
(() => {
  // Görsellerin durakları (gün); WebArtExportTests.days ile aynı.
  const DAYS = [0, 1, 3, 7, 14, 30, 90, 365];
  const root = document.body.dataset.root;
  const T = JSON.parse(document.getElementById('texts').textContent);
  const lang = document.documentElement.lang;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const src = (mascot, state) => `${root}assets/img/${mascot}-${state}.avif`;
  const fill = (text, n) => text.replace('{n}', n);

  // ---- Karakter ----
  // İki katman: yenisi hazır olunca altta beliriyor, eskisi solarak gidiyor.
  const shown = new WeakMap();
  function show(figure, state) {
    if (shown.get(figure) === state) return;
    shown.set(figure, state);
    const next = new Image(520, 520);
    next.alt = '';
    next.className = 'layer';
    next.src = src(figure.dataset.mascot, state);
    const swap = () => {
      if (shown.get(figure) !== state) return;
      const old = figure.querySelectorAll('.layer');
      old[0] ? old[0].before(next) : figure.append(next);
      old.forEach((layer) => {
        layer.classList.add('out');
        setTimeout(() => layer.remove(), 460);
      });
    };
    next.decode().then(swap, swap);
  }
  function hop(figure) {
    figure.classList.remove('hop');
    void figure.offsetWidth;
    figure.classList.add('hop');
  }
  function preload(mascots) {
    for (const mascot of mascots) for (const day of DAYS) new Image().src = src(mascot, day);
  }
  // Is düşüyor ya da yıldız saçılıyor.
  function burst(figure, kind, count) {
    if (calm.matches) return;
    const size = figure.offsetWidth;
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('i');
      bit.className = kind;
      figure.append(bit);
      const x = (Math.random() - .5) * size * .5;
      const frames = kind === 'speck'
        ? [{ transform: `translate(${x}px, ${(Math.random() - .5) * size * .3}px)`, opacity: .9 },
           { transform: `translate(${x * 1.7}px, ${size * .34}px) scale(.5)`, opacity: 0 }]
        : [{ transform: 'scale(0)', opacity: 1 },
           { transform: `translate(${Math.cos(i / count * 6.28) * size * .46}px, ${Math.sin(i / count * 6.28) * size * .4 - size * .06}px) scale(1)`, opacity: 1, offset: .6 },
           { transform: `translate(${Math.cos(i / count * 6.28) * size * .52}px, ${Math.sin(i / count * 6.28) * size * .46 - size * .06}px) scale(0)`, opacity: 0 }];
      bit.animate(frames, { duration: 900 + Math.random() * 500, delay: Math.random() * 200, easing: 'cubic-bezier(.3,.6,.5,1)', fill: 'both' }).finished.then(() => bit.remove());
    }
  }

  // ---- 1. Karşılama: üç saniyede iyileşen Pofi ----
  const hero = document.querySelector('#hero-art .figure');
  const chip = document.querySelector('#hero-art .day-chip');
  let heroRun = 0;
  const dayText = (day) => day === 0 ? T.day0 : fill(T.day, day);
  async function playHero() {
    const run = ++heroRun;
    show(hero, 0);
    chip.textContent = dayText(0);
    await wait(calm.matches ? 600 : 1100);
    for (let i = 1; i < DAYS.length; i++) {
      if (run !== heroRun) return;
      show(hero, DAYS[i]);
      chip.textContent = dayText(DAYS[i]);
      if (i < 5) burst(hero, 'speck', 5);
      await wait(400);
    }
    if (run !== heroRun) return;
    show(hero, 'yay');
    hop(hero);
    burst(hero, 'star', 8);
  }
  hero.addEventListener('click', playHero);
  addEventListener('load', () => { preload(['pofi']); playHero(); });

  // ---- 2. Zamanı ileri al ----
  const stage = $('stage');
  const slider = $('time');
  const crew = [...stage.querySelectorAll('.figure')];
  const [capTitle, capText] = $('caption').children;
  const ticks = [...document.querySelectorAll('.ticks button')];
  let step = -1;
  function setTime(value) {
    const p = value / 7;
    stage.style.setProperty('--p', p.toFixed(3));
    slider.style.setProperty('--fill', `${p * 100}%`);
    // Yarıyı geçince değil, durağa varınca: "1 hafta" yazarken bir haftalık hâl görünsün.
    const now = Math.min(7, Math.floor(value + .02));
    if (now === step) return;
    const better = now > step && step >= 0;
    step = now;
    for (const figure of crew) {
      show(figure, now === 7 ? 'yay' : DAYS[now]);
      if (better) hop(figure);
    }
    if (now === 7 && better) crew.forEach((figure) => burst(figure, 'star', 6));
    [capTitle.textContent, capText.textContent] = T.stages[now];
    slider.setAttribute('aria-valuetext', T.stages[now][0]);
    ticks.forEach((tick) => tick.setAttribute('aria-pressed', String(+tick.value === now)));
  }
  let glide = 0;
  function glideTo(target) {
    cancelAnimationFrame(glide);
    if (calm.matches) { slider.value = target; setTime(target); return; }
    const from = +slider.value, start = performance.now(), length = 350 + Math.abs(target - from) * 260;
    const tick = (now) => {
      // İlk karenin zamanı start'tan önce olabiliyor.
      const t = Math.max(0, Math.min(1, (now - start) / length));
      const value = from + (target - from) * t;
      slider.value = value;
      setTime(t === 1 ? target : value);
      if (t < 1) glide = requestAnimationFrame(tick);
    };
    glide = requestAnimationFrame(tick);
  }
  slider.addEventListener('input', () => { cancelAnimationFrame(glide); setTime(+slider.value); });
  slider.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    glideTo(Math.max(0, Math.min(7, step + move)));
  });
  ticks.forEach((tick) => tick.addEventListener('click', () => glideTo(+tick.value)));
  setTime(0);
  whenNear(stage, () => preload(['herta', 'uta', 'piril']), '0px');

  // ---- 3. Tanışma: dokununca seviniyor ----
  document.querySelectorAll('.tile .figure').forEach((figure) => {
    let timer;
    figure.addEventListener('click', () => {
      show(figure, 'yay');
      hop(figure);
      burst(figure, 'star', 6);
      clearTimeout(timer);
      timer = setTimeout(() => show(figure, 365), 1600);
    });
  });

  // ---- 4. Hesaplayıcı ----
  const form = $('calc');
  const resultPofi = document.querySelector('.calc-result .figure');
  const iso = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const number = new Intl.NumberFormat(lang);
  const money = new Intl.NumberFormat(lang, { style: 'currency', currency: T.currency, maximumFractionDigits: 0 });
  form.date.max = iso(today());
  form.date.value = iso(new Date(today().getTime() - 12 * 86400000 + 43200000));
  function calculate() {
    const quit = form.status.value === 'quit';
    $('date-field').hidden = !quit;
    const [y, m, d] = form.date.value.split('-').map(Number);
    const start = quit && y ? new Date(y, m - 1, d) : null;
    // Yaz saati geçişinde gün 23 ya da 25 saat; o yüzden yuvarlama.
    const days = start ? Math.round((today() - start) / 86400000) : null;
    const known = days !== null && days >= 0;
    $('result').hidden = !known;
    if (known) {
      // "90,5" de "90.5" de yazılabiliyor.
      const price = Math.max(0, parseFloat(form.price.value.replace(',', '.')) || 0);
      const cigarettes = days * Math.max(0, Math.min(200, +form.perday.value || 0));
      $('r-cigs').textContent = number.format(cigarettes);
      $('r-money').textContent = money.format(cigarettes / 20 * price);
      $('result-title').textContent = days === 0 ? T.result0 : days === 1 && T.result1 ? T.result1 : fill(T.result, number.format(days));
      show(resultPofi, DAYS.findLast((day) => day <= days));
    } else {
      $('result-title').textContent = quit && start ? T.futureDate : T.future;
      show(resultPofi, 7);
    }
  }
  form.addEventListener('input', calculate);
  form.addEventListener('submit', (event) => event.preventDefault());
  calculate();

  // ---- 5. Üç nefes ---- (süreler uygulamadaki BreathPhase'ten)
  const ring = $('ring'), word = $('breath-word'), go = $('breath-go');
  let breathing = 0;
  const say = (text, count) => {
    word.replaceChildren(document.createElement('span'));
    word.firstChild.textContent = text;
    if (count) { const small = document.createElement('small'); small.textContent = fill(T.count, count); word.firstChild.append(small); }
  };
  async function breathe() {
    const run = ++breathing;
    go.textContent = T.stop;
    for (let i = 1; i <= 3; i++) {
      for (const [text, move, ms] of [[T.inhale, 'in', 1700], [T.hold, 'in', 500], [T.exhale, 'outward', 2000], [T.rest, 'outward', 800]]) {
        say(text, i);
        ring.className = `ring ${move}`;
        await wait(ms);
        if (run !== breathing) return;
      }
    }
    breathing = 0;
    say(T.done);
    go.textContent = T.again;
  }
  go.addEventListener('click', () => {
    if (!breathing) { breathe(); return; }
    breathing = 0;
    ring.className = 'ring outward';
    say(T.ready);
    go.textContent = T.go;
  });

  // ---- 6. Madalya ----
  const medal = $('medal');
  const award = () => { medal.classList.remove('fly'); void medal.offsetWidth; medal.classList.add('fly'); };
  whenNear(medal, award, '-25%');
  medal.querySelector('button').addEventListener('click', award);

  function whenNear(element, action, margin) {
    const watcher = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watcher.disconnect();
      action();
    }, { rootMargin: margin.startsWith('-') ? `${margin} 0px` : margin });
    watcher.observe(element);
  }
})();
