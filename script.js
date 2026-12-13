/* Birthday surprise for Syed Farman Shah. Plain JavaScript, no libraries. */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const GOLDS = ['#d4af37', '#ffd700', '#fff3b0', '#ffffff', '#b8860b'];
  const pick = () => GOLDS[(Math.random() * GOLDS.length) | 0];

  /* ---------- Canvases ---------- */
  const ambient = $('#ambient');
  const fx = $('#fx');
  const actx = ambient.getContext('2d');
  const fctx = fx.getContext('2d');
  let W = 0;
  let H = 0;
  let dust = [];
  let bits = [];     // confetti and sparks
  let rockets = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    [[ambient, actx], [fx, fctx]].forEach(([c, ctx]) => {
      c.width = W * dpr;
      c.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    const count = calm ? 25 : Math.min(110, Math.round(W / 11) + 20);
    dust = Array.from({ length: count }, (_, i) => ({
      x: rand(0, W),
      y: rand(0, H),
      star: i % 7 === 0,               // every 7th is a floating star
      r: rand(.6, 2.2),
      v: rand(.12, .55),
      phase: rand(0, 6.28)
    }));
  }

  function drawStar(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const d = i % 2 ? r * .45 : r;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawAmbient(t, step) {
    actx.clearRect(0, 0, W, H);
    for (const p of dust) {
      // stars float upwards, dust falls
      p.y += (p.star ? -p.v * .5 : p.v) * step;
      p.x += Math.sin(t / 1500 + p.phase) * .25 * step;
      if (p.y > H + 10) p.y = -10;
      if (p.y < -10) p.y = H + 10;
      actx.globalAlpha = .35 + .5 * Math.abs(Math.sin(t / 900 + p.phase));
      actx.fillStyle = p.star ? '#ffd700' : '#d4af37';
      if (p.star) {
        drawStar(actx, p.x, p.y, p.r * 3.2);
      } else {
        actx.beginPath();
        actx.arc(p.x, p.y, p.r, 0, 6.2832);
        actx.fill();
      }
    }
    actx.globalAlpha = 1;
  }

  function burst(x, y, n = 70, power = 6) {
    if (calm) n = Math.round(n / 3);
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.2832);
      const s = rand(1, power);
      bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, fade: rand(.010, .022), g: .06, c: pick(), size: rand(1.4, 3), spark: true });
    }
  }

  function confetti(n = 180) {
    if (calm) n = 50;
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0;
      bits.push({
        x: left ? -5 : W + 5, y: H * .75,
        vx: (left ? 1 : -1) * rand(2, Math.max(6, W / 90)), vy: -rand(5, 15),
        life: 1, fade: rand(.004, .008), g: .22, c: pick(),
        size: rand(5, 10), rot: rand(0, 6), spin: rand(-.3, .3), spark: false
      });
    }
  }

  function firework(x = rand(W * .12, W * .88), y = rand(H * .12, H * .45)) {
    rockets.push({ x, y: H + 10, target: y, vy: -Math.max(9, H / 70) });
  }

  function fireworksShow(n = 6, gap = 350) {
    if (calm) n = Math.min(n, 2);
    for (let i = 0; i < n; i++) setTimeout(() => firework(), i * gap);
  }

  function drawFx(step) {
    fctx.clearRect(0, 0, W, H);
    rockets = rockets.filter((r) => {
      r.y += r.vy * step;
      fctx.fillStyle = '#fff3b0';
      fctx.fillRect(r.x - 1.5, r.y, 3, 14);
      if (r.y > r.target) return true;
      burst(r.x, r.y, 90, 6.5);
      return false;
    });
    bits = bits.filter((p) => {
      p.vx *= Math.pow(.98, step);
      p.vy = p.vy * Math.pow(.98, step) + p.g * step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.life -= p.fade * step;
      if (p.life <= 0 || p.y > H + 30) return false;
      fctx.globalAlpha = Math.min(1, p.life * 1.6);
      fctx.fillStyle = fctx.strokeStyle = p.c;
      if (p.spark) {
        fctx.lineWidth = p.size;
        fctx.beginPath();
        fctx.moveTo(p.x, p.y);
        fctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
        fctx.stroke();
      } else {
        p.rot += p.spin * step;
        fctx.save();
        fctx.translate(p.x, p.y);
        fctx.rotate(p.rot);
        fctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * Math.abs(Math.cos(p.rot * 2)) + 1);
        fctx.restore();
      }
      return true;
    });
    fctx.globalAlpha = 1;
  }

  let last = 0;
  function loop(t) {
    const step = Math.min((t - last) / 16.67 || 1, 3); // same speed on 60Hz and 120Hz screens
    last = t;
    drawAmbient(t, step);
    drawFx(step);
    requestAnimationFrame(loop);
  }

  resize();
  let lastWidth = W;
  window.addEventListener('resize', () => {
    // phones resize when the address bar hides, so only reshuffle on width changes
    if (window.innerWidth !== lastWidth || window.innerHeight !== H) {
      lastWidth = window.innerWidth;
      resize();
    }
  });
  requestAnimationFrame(loop);

  const centerOf = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  /* =================================================================
     TRUSTED TIME
     Unlock moment: 16 January 2027, 12:00 AM Asia/Karachi (UTC+5,
     no daylight saving). That is 15 January 19:00 UTC, the same instant
     on every device, whatever its time zone.
     To change the year, edit it here AND in _worker.js.
     ================================================================= */
  const FIRST_YEAR = 2027;
  const PKT = 5 * 3600 * 1000;
  const jan16 = (year) => Date.UTC(year, 0, 16) - PKT; // midnight in Pakistan
  const hosted = location.protocol.startsWith('http');
  // Previews work only for a copy opened from your own computer, never online.
  const preview = hosted ? null : new URLSearchParams(location.search).get('preview');
  const unlockAt = preview === 'unlock' ? Date.now() + 10000 : jan16(FIRST_YEAR);

  let serverBase = null; // server time at the last sync
  let perfBase = 0;      // performance.now() at that sync (ignores device clock changes)

  // Online: the server's clock. Opened as a file: only the device clock exists.
  function now() {
    if (!hosted) return Date.now();
    return serverBase === null ? null : serverBase + (performance.now() - perfBase);
  }

  async function syncTime() {
    if (!hosted) return;
    try {
      const res = await fetch(`${location.pathname}?t=${Math.random()}`, { method: 'HEAD', cache: 'no-store' });
      const date = Date.parse(res.headers.get('date'));
      if (!Number.isFinite(date)) return;
      serverBase = date + (Number(res.headers.get('age')) || 0) * 1000;
      perfBase = performance.now();
    } catch { /* offline: stay locked and try again */ }
  }

  const split = (seconds) => [seconds / 86400, (seconds / 3600) % 24, (seconds / 60) % 60, seconds % 60]
    .map((v) => String(Math.floor(v)).padStart(2, '0'));

  /* =================================================================
     THE BIRTHDAY WEBSITE (starts only after unlock)
     ================================================================= */
  function initSite() {

  /* ---------- Fireworks on hero and finale while visible ---------- */
  const showing = new Set();
  const showObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        showing.add(e.target.id);
        if (e.target.id === 'finale') fireworksShow(5);
      } else {
        showing.delete(e.target.id);
      }
    });
  }, { threshold: .35 });
  showObserver.observe($('#home'));
  showObserver.observe($('#finale'));
  setTimeout(() => fireworksShow(3, 500), 1200);
  setInterval(() => {
    if (!calm && !document.hidden && showing.size) firework(rand(W * .1, W * .9), rand(H * .08, H * .35));
  }, 1800);

  /* ---------- Music ---------- */
  const audio = $('#audio');
  const player = $('#player');
  const panel = $('#playerPanel');
  const disc = $('#disc');
  const playBtn = $('#playBtn');
  const seek = $('#seek');
  const note = $('#playerNote');
  const fmt = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

  function playMusic() {
    audio.play().catch(() => {
      note.textContent = 'Music could not play. Check that music/birthday.mp3 exists.';
    });
  }
  function syncPlayState() {
    const on = !audio.paused;
    player.classList.toggle('playing', on);
    playBtn.textContent = on ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  }
  function showProgress() {
    $('#current').textContent = fmt(audio.currentTime);
    $('#duration').textContent = fmt(audio.duration);
    if (audio.duration) seek.value = (audio.currentTime / audio.duration) * 100;
    seek.setAttribute('aria-valuetext', `${fmt(audio.currentTime)} of ${fmt(audio.duration)}`);
  }
  disc.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    disc.setAttribute('aria-expanded', String(!panel.hidden));
    disc.setAttribute('aria-label', panel.hidden ? 'Show music player' : 'Hide music player');
  });
  playBtn.addEventListener('click', () => (audio.paused ? playMusic() : audio.pause()));
  audio.addEventListener('play', syncPlayState);
  audio.addEventListener('pause', syncPlayState);
  audio.addEventListener('timeupdate', showProgress);
  audio.addEventListener('loadedmetadata', showProgress);
  seek.addEventListener('input', () => {
    if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration;
  });
  $('#volume').addEventListener('input', (e) => { audio.volume = e.target.value; });
  audio.volume = .7;
  if (Math.abs(audio.volume - .7) > .01) {       // iPhone and iPad ignore software volume
    $('#volumeRow').hidden = true;
    note.textContent = 'Use your phone buttons for volume.';
  }
  showProgress();

  /* ---------- Open your surprise ---------- */
  $('#openSurprise').addEventListener('click', (e) => {
    playMusic(); // allowed because the visitor tapped the button
    burst(...centerOf(e.currentTarget), 130, 10);
    confetti();
    fireworksShow(5, 250);
    const curtain = $('#curtain');
    curtain.classList.remove('play');
    void curtain.offsetWidth; // restart the animation
    curtain.classList.add('play');
    setTimeout(() => $('#countdown').scrollIntoView(), 700);
  });

  /* ---------- Countdown to the next 16 January (Pakistan time) ---------- */
  let celebrated = false;

  function tick() {
    const t = now() ?? unlockAt;
    const pkt = new Date(t + PKT); // read with getUTC* to get the Pakistan date
    const isToday = preview === 'birthday' || (pkt.getUTCMonth() === 0 && pkt.getUTCDate() === 16);
    $('#clock').hidden = isToday;
    $('#countLead').hidden = isToday;
    $('#specialDay').hidden = !isToday;
    if (isToday) {
      if (!celebrated) {
        celebrated = true;
        confetti();
        fireworksShow(6);
      }
      return;
    }
    celebrated = false;
    let target = jan16(pkt.getUTCFullYear());
    if (t >= target) target = jan16(pkt.getUTCFullYear() + 1);
    const [d, h, m, sec] = split(Math.ceil((target - t) / 1000));
    $('#days').textContent = d;
    $('#hours').textContent = h;
    $('#minutes').textContent = m;
    $('#seconds').textContent = sec;
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Scroll reveal ---------- */
  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visible');
      revealer.unobserve(e.target);
    });
  }, { threshold: .08 });
  $$('.reveal').forEach((el) => revealer.observe(el));

  /* ---------- Typing letter ---------- */
  const lines = $$('#letterFull p').map((p) => Array.from(p.textContent)); // Array.from keeps emoji whole
  const typed = $('#letterTyped');
  let typingTimer;

  function typeLetter() {
    clearTimeout(typingTimer);
    typed.textContent = '';
    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    let line = 0;
    let i = 0;
    let p;
    (function next() {
      if (line >= lines.length) return;
      if (i === 0) {
        p = document.createElement('p');
        p.append(document.createTextNode(''), cursor);
        typed.append(p);
      }
      p.firstChild.textContent += lines[line][i++];
      let delay = 38;
      if (i >= lines[line].length) {
        line++;
        i = 0;
        delay = 420;
      }
      typingTimer = setTimeout(next, delay);
    })();
  }
  const letterObserver = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    letterObserver.disconnect();
    typeLetter();
  }, { threshold: .3 });
  letterObserver.observe($('.letter'));
  $('#replayLetter').addEventListener('click', () => {
    letterObserver.disconnect();
    typeLetter();
  });

  /* ---------- Cake ---------- */
  const cake = $('#bigCake');
  const wishBtn = $('#wishBtn');
  const wishMsg = $('#wishMsg');

  wishBtn.addEventListener('click', () => {
    const out = !cake.classList.contains('out');
    cake.classList.toggle('out', out);
    cake.setAttribute('aria-label', `Three layer birthday cake with ${out ? 'candles blown out' : 'lit candles'}`);
    wishBtn.textContent = out ? 'LIGHT THE CANDLES AGAIN 🕯️' : 'MAKE A WISH ✨';
    wishMsg.textContent = out ? 'MAY ALL YOUR WISHES COME TRUE!' : '';
    wishMsg.classList.toggle('show', out);
    if (!out) return;
    confetti(220);
    fireworksShow(8, 300);
  });

  /* ---------- Gift box ---------- */
  const gift = $('#giftBox');
  gift.addEventListener('click', () => {
    const open = !gift.classList.contains('open');
    gift.classList.toggle('open', open);
    gift.setAttribute('aria-expanded', String(open));
    gift.setAttribute('aria-label', open ? 'Close the gift box' : 'Open the gift box');
    $('#secret').hidden = !open;
    $('#giftLead').textContent = open ? 'Tap the box again to close it' : 'Tap the box to open it';
    if (!open) return;
    playMusic(); // opening the gift starts the music
    const [x, y] = centerOf(gift);
    burst(x, y - 30, 160, 11);
    setTimeout(() => burst(x, y - 60, 90, 8), 350);
  });

  $('#celebrate').addEventListener('click', () => {
    confetti(220);
    fireworksShow(10, 250);
  });

  /* ---------- Ripple, 3D tilt and mouse glow ---------- */
  $$('.btn, .play').forEach((btn) => {
    btn.style.position = 'relative';
    btn.style.overflow = 'hidden';
    btn.addEventListener('click', (e) => {
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2;
      const x = e.clientX ? e.clientX - r.left : r.width / 2;  // keyboard clicks start at the centre
      const y = e.clientY ? e.clientY - r.top : r.height / 2;
      const dot = document.createElement('span');
      dot.className = 'ripple';
      dot.style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`;
      btn.append(dot);
      setTimeout(() => dot.remove(), 700);
    });
  });

  function addTilt(area, target, strength) {
    area.addEventListener('pointermove', (e) => {
      if (calm) return;
      const r = area.getBoundingClientRect();
      target.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * strength}deg`);
      target.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * strength}deg`);
    });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach((type) => area.addEventListener(type, () => {
      target.style.setProperty('--rx', '0deg');
      target.style.setProperty('--ry', '0deg');
    }));
  }
  $$('.tilt').forEach((el) => addTilt(el, el, 14));
  addTilt($('.cake-stage'), cake, 18);

  if (finePointer) {
    const glow = $('#glow');
    window.addEventListener('pointermove', (e) => {
      glow.style.opacity = '1';
      glow.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { glow.style.opacity = '0'; });
  }

  /* ---------- Balloons, gift boxes, ribbons and shapes (all drawn in code) ---------- */
  const piece = (parent, className, css) => {
    const el = document.createElement('span');
    el.className = className;
    el.style.cssText = css;
    parent.append(el);
    return el;
  };
  function decorate(selector, kinds) {
    const section = $(selector);
    const layer = piece(section, 'decor', '');
    layer.setAttribute('aria-hidden', 'true');
    section.prepend(layer);
    if (kinds.includes('ribbons')) {
      layer.insertAdjacentHTML('beforeend', ['top', 'bottom'].map((pos) =>
        `<svg class="ribbon ${pos}" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M-20 70C150-10 300 140 500 60S850 0 1000 70s180 20 220-10"/>
          <path d="M-20 90C180 10 320 150 520 80S840 30 1010 90s170 10 210-20"/></svg>`).join(''));
    }
    if (kinds.includes('balloons')) {
      // [left %, size px, delay s, duration s], kept near the edges so text stays readable
      [[2, 46, 0, 15], [10, 32, 6, 19], [86, 50, 3, 17], [93, 34, 9, 14]].forEach(([x, size, delay, time]) =>
        piece(layer, 'balloon', `left:${x}%;--s:${size}px;animation-delay:-${delay}s;animation-duration:${time}s`));
    }
    if (kinds.includes('gifts')) {
      [['left:5%', 'bottom:9%', 0], ['right:6%', 'top:12%', 1.4]].forEach(([x, y, delay]) => {
        const g = piece(layer, 'mini-gift', `${x};${y};animation-delay:-${delay}s`);
        g.innerHTML = '<svg><use href="#i-gift"/></svg>';
      });
    }
    if (kinds.includes('shapes')) {
      [[7, 22, 'diamond'], [90, 34, 'ring'], [4, 70, 'ring'], [94, 78, 'diamond']].forEach(([x, y, type], i) =>
        piece(layer, `shape ${type}`, `left:${x}%;top:${y}%;animation-delay:-${i * 2}s`));
    }
  }
  decorate('#home', ['ribbons', 'balloons', 'gifts', 'shapes']);
  decorate('#gallery', ['shapes']);
  decorate('#friendship', ['shapes']);
  decorate('#timeline', ['shapes']);
  decorate('#cake', ['balloons', 'gifts']);
  decorate('#finale', ['ribbons', 'balloons', 'gifts', 'shapes']);

  // floating hearts and stars on the gallery cards
  $$('.memory').forEach((card, i) => {
    ['♥', '✦', '★'].forEach((char, j) => {
      const el = piece(card, 'twinkle', `left:${[12, 80, 68][j]}%;top:${[18, 12, 82][j]}%;animation-delay:-${(i + j) * .7}s`);
      el.textContent = char;
      el.setAttribute('aria-hidden', 'true');
    });
  });

  /* ---------- Timeline line fills with gold while scrolling ---------- */
  const journey = $('#journey');
  const fill = () => {
    const r = journey.getBoundingClientRect();
    const done = Math.min(1, Math.max(0, (window.innerHeight * .75 - r.top) / r.height));
    journey.style.setProperty('--fill', done.toFixed(3));
  };
  window.addEventListener('scroll', fill, { passive: true });
  window.addEventListener('resize', fill);
  fill();

  } // end of initSite

  /* =================================================================
     TIME LOCK
     ================================================================= */
  const lock = $('#lock');
  const overlay = $('#unlock');
  const siteTemplate = $('#siteTemplate');
  let mounted = false;
  let unlocking = false;

  // The website markup. Online, the server only sends it after unlock time.
  async function getSite() {
    if (siteTemplate.content.childElementCount) return siteTemplate.content;
    const res = await fetch(`${location.pathname}?t=${Math.random()}`, { cache: 'no-store' });
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const content = doc.querySelector('#siteTemplate')?.content;
    if (!content?.childElementCount) throw new Error('still locked');
    return content;
  }

  function mount(content) {
    if (mounted) return;
    mounted = true;
    lock.hidden = true;
    document.title = 'Happy Birthday, Syed Farman Shah';
    $('#site').append(document.importNode(content, true));
    window.scrollTo(0, 0);
    initSite();
  }

  function playUnlock(content) {
    lock.classList.add('leaving');
    overlay.hidden = false;
    $('#enterBtn').focus();
    confetti(260);
    burst(W / 2, H / 2, 180, 12);
    fireworksShow(12, 400);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      mount(content);
      overlay.classList.add('leaving');
      setTimeout(() => { overlay.hidden = true; }, 900);
    };
    $('#enterBtn').addEventListener('click', finish);
    setTimeout(finish, 7000);
  }

  let wasLocked = false;
  async function checkLock() {
    if (mounted || unlocking) return;
    const t = now();
    if (preview === 'site' || preview === 'birthday' || (t !== null && t >= unlockAt)) {
      unlocking = true;
      ['#lDays', '#lHours', '#lMinutes', '#lSeconds'].forEach((id) => { $(id).textContent = '00'; });
      try {
        const content = await getSite();
        if (wasLocked) playUnlock(content); // was waiting on screen
        else mount(content);                // arrived after unlock: straight in
      } catch {
        setTimeout(() => { unlocking = false; }, 1500);
      }
      return;
    }
    wasLocked = true;
    lock.hidden = false;
    $('#lockStatus').textContent = t === null ? 'Connecting to check the time…' : '';
    if (t === null) return;
    const [d, h, m, s] = split(Math.ceil((unlockAt - t) / 1000));
    $('#lDays').textContent = d;
    $('#lHours').textContent = h;
    $('#lMinutes').textContent = m;
    $('#lSeconds').textContent = s;
  }

  syncTime().then(() => {
    checkLock();
    setInterval(checkLock, 250);
  });
  setInterval(() => { if (!mounted || now() === null) syncTime(); }, 20000);
  // phones pause timers while asleep, so re-check the time on return
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncTime().then(checkLock);
  });
})();
