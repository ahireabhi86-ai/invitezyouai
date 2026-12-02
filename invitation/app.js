/* =========================================================
   Bhagyashree & Abhijeet — interactive wedding invitation
   ========================================================= */
(() => {
  'use strict';

  /* ------------------------------------------------------------------
   *  WEDDING CONFIG — everything you might want to change lives here.
   * ------------------------------------------------------------------ */
  const WEDDING = {
    // Set to true once the date, venue and photos are real.
    // It hides the "Preview" banner at the top of the page.
    confirmed: false,

    bride: 'Bhagyashree',
    groom: 'Abhijeet',
    invocation: 'श्री गणेशाय नमः', // set to '' to remove this line
    hostLine: 'Together with their families',
    inviteLine: 'invite you to',
    eventLine: 'celebrate their marriage',

    // Ceremony start and end (ISO 8601). Drives the countdown and calendar.
    start: '2027-02-20T19:00:00+05:30',
    end: '2027-02-20T23:30:00+05:30',
    timezone: 'Asia/Kolkata',

    venue: {
      name: 'The Royal Lawns',
      lines: ['Baner Road', 'Pune, Maharashtra 411045'],
    },
    note: 'Reception to follow',

    // Any number of photos; the layout alternates tilt and overlap.
    photos: [
      { src: 'assets/img/photo-couple.jpg', alt: 'A bride and groom in ivory and gold wedding attire', caption: 'Together' },
      { src: 'assets/img/photo-hands.jpg', alt: 'The couple holding hands, showing mehndi and wedding rings', caption: 'Forever' },
    ],

    rsvp: {
      deadline: 'Kindly respond by 5 February 2027',
      whatsapp: '', // digits with country code, e.g. '919876543210'
      email: '', // e.g. 'couple@example.com'
      endpoint: '', // optional URL that accepts a JSON POST
      maxGuests: 6,
    },

    music: { volume: 0.75 },
  };

  /* ------------------------------------------------------------------
   *  Helpers
   * ------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slug = `${WEDDING.bride}-${WEDDING.groom}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  // Browsers may apply the URL fragment after DOMContentLoaded; restore the cover.
  window.addEventListener('load', () => { if (root.classList.contains('is-locked')) window.scrollTo(0, 0); });

  /* ------------------------------------------------------------------
   *  Fill the page from the config
   * ------------------------------------------------------------------ */
  const start = new Date(WEDDING.start);
  const end = new Date(WEDDING.end);
  const address = [WEDDING.venue.name, ...WEDDING.venue.lines].join(', ');

  function dateParts(options) {
    const opts = { hour12: true, ...options };
    try {
      return new Intl.DateTimeFormat('en-US', { timeZone: WEDDING.timezone, ...opts });
    } catch (err) {
      return new Intl.DateTimeFormat('en-US', opts); // unknown time zone: use the visitor's
    }
  }
  const parts = Object.fromEntries(
    dateParts({ weekday: 'long', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
      .formatToParts(start).map(p => [p.type, p.value])
  );
  const monthLong = dateParts({ month: 'long' }).format(start);
  const timeLabel = `At ${parts.hour}${parts.minute === '00' ? '' : ':' + parts.minute} ${parts.dayPeriod}`;
  const fullDate = `${parts.weekday}, ${parts.day} ${monthLong} ${parts.year}`;

  const values = {
    bride: WEDDING.bride,
    groom: WEDDING.groom,
    invocation: WEDDING.invocation,
    hostLine: WEDDING.hostLine,
    inviteLine: WEDDING.inviteLine,
    eventLine: WEDDING.eventLine,
    weekday: parts.weekday.toUpperCase(),
    month: parts.month,
    day: parts.day,
    year: parts.year,
    time: timeLabel,
    venueName: WEDDING.venue.name,
    venueLine1: WEDDING.venue.lines[0] || '',
    venueLine2: WEDDING.venue.lines[1] || '',
    venueAddress: WEDDING.venue.lines.join(', '),
    note: WEDDING.note,
    rsvpDeadline: WEDDING.rsvp.deadline,
    fullDate,
  };
  $$('[data-bind]').forEach(el => {
    const value = values[el.dataset.bind];
    if (value !== undefined) el.textContent = value;
    if (el.hasAttribute('data-hide-empty') && !value) el.hidden = true;
  });
  document.title = `${WEDDING.bride} & ${WEDDING.groom} — Wedding Invitation`;

  const notice = $('#notice');
  function hideNotice() {
    notice.remove();
    root.style.setProperty('--notice-h', '0px');
    root.style.setProperty('--hero-gap', '-12px'); // let the envelope flap peek over the card
  }
  if (WEDDING.confirmed) {
    hideNotice();
  } else {
    // the banner wraps on narrow screens: keep the layout offsets in step with its height
    const measure = () => root.style.setProperty('--notice-h', `${notice.offsetHeight}px`);
    measure();
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(notice);
    $('#noticeClose').addEventListener('click', hideNotice);
  }

  /* ------------------------------------------------------------------
   *  Photos
   * ------------------------------------------------------------------ */
  const moments = $('#moments');
  moments.textContent = ''; // drop the static fallback photos
  WEDDING.photos.forEach(photo => {
    const fig = document.createElement('figure');
    fig.className = 'polaroid reveal';
    fig.tabIndex = 0;
    fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', `View photo${photo.caption ? `: ${photo.caption}` : ''}`);

    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = photo.alt || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    fig.append(img);

    if (photo.caption) {
      const cap = document.createElement('figcaption');
      cap.textContent = photo.caption;
      fig.append(cap);
    }

    fig.addEventListener('click', () => openLightbox(photo));
    fig.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(photo);
      }
    });
    moments.append(fig);
  });

  /* ------------------------------------------------------------------
   *  Lightbox
   * ------------------------------------------------------------------ */
  const lightbox = $('#lightbox');
  let lastFocus = null;

  function openLightbox(photo) {
    lastFocus = document.activeElement;
    $('#lightboxImg').src = photo.src;
    $('#lightboxImg').alt = photo.alt || '';
    $('#lightboxCap').textContent = photo.caption || '';
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add('is-open'));
    $('#lightboxClose').focus();
  }
  function closeLightbox() {
    lightbox.classList.remove('is-open');
    setTimeout(() => { lightbox.hidden = true; }, 260);
    if (lastFocus) lastFocus.focus();
  }
  $('#lightboxClose').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
  });

  /* ------------------------------------------------------------------
   *  Countdown
   * ------------------------------------------------------------------ */
  const cd = {
    days: $('[data-cd="days"]'),
    hours: $('[data-cd="hours"]'),
    minutes: $('[data-cd="minutes"]'),
    seconds: $('[data-cd="seconds"]'),
  };
  const two = n => String(n).padStart(2, '0');

  function tick() {
    const diff = start.getTime() - Date.now();
    if (!(diff > 0)) {
      $('#countdown').hidden = true;
      $('#countdownDone').hidden = false;
      return false;
    }
    const total = Math.floor(diff / 1000);
    cd.days.textContent = two(Math.floor(total / 86400));
    cd.hours.textContent = two(Math.floor(total / 3600) % 24);
    cd.minutes.textContent = two(Math.floor(total / 60) % 60);
    cd.seconds.textContent = two(total % 60);
    return true;
  }
  if (tick()) setInterval(tick, 1000);

  /* ------------------------------------------------------------------
   *  Calendar
   * ------------------------------------------------------------------ */
  const calTitle = `${WEDDING.bride} & ${WEDDING.groom} — Wedding`;
  const calDetails = `${WEDDING.hostLine} ${WEDDING.inviteLine} ${WEDDING.eventLine}. ${WEDDING.note}`;
  const stamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  $('#gcal').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + `&text=${encodeURIComponent(calTitle)}`
    + `&dates=${stamp(start)}/${stamp(end)}`
    + `&details=${encodeURIComponent(calDetails)}`
    + `&location=${encodeURIComponent(address)}`
    + `&ctz=${encodeURIComponent(WEDDING.timezone)}`;

  $('#ics').addEventListener('click', () => {
    const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//invitezyouai//wedding-invitation//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${slug}-${start.getTime()}@invitezyouai`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(calTitle)}`,
      `LOCATION:${esc(address)}`,
      `DESCRIPTION:${esc(calDetails)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-wedding.ics`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  /* ------------------------------------------------------------------
   *  Venue map (loaded only when asked for)
   * ------------------------------------------------------------------ */
  const map = $('#map');
  const mapToggle = $('#mapToggle');
  const mapFrame = $('#mapFrame');
  $('#directions').href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  mapToggle.addEventListener('click', () => {
    const open = map.classList.toggle('is-open');
    mapToggle.setAttribute('aria-expanded', String(open));
    mapToggle.textContent = open ? 'Hide map' : 'Show map';
    if (open && !mapFrame.src) {
      mapFrame.src = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed`;
    }
  });

  /* ------------------------------------------------------------------
   *  Toast
   * ------------------------------------------------------------------ */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
  }

  /* ------------------------------------------------------------------
   *  Music
   * ------------------------------------------------------------------ */
  const audio = $('#music');
  const musicBtn = $('#musicBtn');
  const volume = WEDDING.music.volume;
  let fadeTimer = 0;

  function fade(to, ms, done) {
    clearInterval(fadeTimer);
    const from = audio.volume;
    const t0 = performance.now();
    fadeTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = from + (to - from) * k;
      if (k >= 1) {
        clearInterval(fadeTimer);
        if (done) done();
      }
    }, 30);
  }
  function playMusic() {
    audio.volume = 0;
    const played = audio.play();
    if (played && typeof played.then === 'function') {
      played.then(() => fade(volume, 1600)).catch(() => {});
    } else {
      fade(volume, 1600);
    }
  }
  function pauseMusic() {
    fade(0, 350, () => audio.pause());
  }
  function syncMusicButton() {
    const playing = !audio.paused;
    musicBtn.classList.toggle('is-playing', playing);
    musicBtn.setAttribute('aria-pressed', String(playing));
    musicBtn.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    musicBtn.title = playing ? 'Pause music' : 'Play music';
  }
  musicBtn.addEventListener('click', () => {
    if (audio.paused) playMusic(); else pauseMusic();
  });
  audio.addEventListener('play', syncMusicButton);
  audio.addEventListener('pause', syncMusicButton);
  audio.addEventListener('error', () => { musicBtn.hidden = true; });

  /* ------------------------------------------------------------------
   *  Drifting petals
   * ------------------------------------------------------------------ */
  const petals = (() => {
    const canvas = $('#petals');
    const ctx = canvas.getContext('2d');
    const fills = ['rgba(255,255,255,.95)', 'rgba(252,241,228,.95)', 'rgba(233,211,160,.9)', 'rgba(255,250,240,.95)'];
    let w = 0, h = 0, dpr = 1, items = [], raf = 0, last = 0, running = false;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function ambient() {
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        s: 4.5 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 8,
        vy: 16 + Math.random() * 22,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 1.1,
        sway: 12 + Math.random() * 22,
        freq: 0.4 + Math.random() * 0.7,
        ph: Math.random() * Math.PI * 2,
        t: Math.random() * 10,
        alpha: 0.4 + Math.random() * 0.4,
        fill: fills[Math.floor(Math.random() * fills.length)],
      };
    }

    function draw(p) {
      const s = p.s;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.95, -s * 0.55, s * 0.8, s * 0.75, 0, s);
      ctx.bezierCurveTo(-s * 0.8, s * 0.75, -s * 0.95, -s * 0.55, 0, -s);
      ctx.closePath();
      ctx.fillStyle = p.fill;
      ctx.fill();
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = 'rgba(176,142,84,.4)';
      ctx.stroke();
      ctx.restore();
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      ctx.clearRect(0, 0, w, h);

      for (let i = items.length - 1; i >= 0; i--) {
        const p = items[i];
        p.t += dt;
        p.rot += p.vr * dt;
        if (p.burst) {
          p.vy += p.g * dt;
          p.vx *= 1 - 0.7 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.age += dt;
          p.alpha = p.a * Math.max(0, 1 - p.age / p.life);
          if (p.age >= p.life) { items.splice(i, 1); continue; }
        } else {
          p.x += (p.vx + Math.sin(p.t * p.freq + p.ph) * p.sway) * dt;
          p.y += p.vy * dt;
          if (p.y > h + 16) { p.y = -16; p.x = Math.random() * w; }
          if (p.x < -20) p.x = w + 20;
          if (p.x > w + 20) p.x = -20;
        }
        draw(p);
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      resize();
      const target = w < 600 ? 9 : 16;
      items = Array.from({ length: target }, ambient);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }
    function burst(x, y, count = 46) {
      if (!running) return;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 110 + Math.random() * 380;
        items.push({
          x, y,
          s: 4.5 + Math.random() * 7,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 170,
          g: 240 + Math.random() * 180,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 5,
          t: 0,
          a: 0.95,
          alpha: 0.95,
          age: 0,
          life: 2 + Math.random() * 1.8,
          fill: fills[Math.floor(Math.random() * fills.length)],
          burst: true,
        });
      }
    }

    window.addEventListener('resize', () => { if (running) resize(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (!reduceMotion) start();
    });

    return { start, stop, burst };
  })();
  if (!reduceMotion) petals.start();

  /* ------------------------------------------------------------------
   *  Envelope opening sequence
   * ------------------------------------------------------------------ */
  const cover = $('#cover');
  const main = $('#invitation');
  const openBtn = $('#openInvitation');
  const envelope = openBtn;
  const letter = $('.envelope__letter', openBtn);
  const flap = $('.envelope__flap', openBtn);
  const seal = $('.envelope__seal', openBtn);
  const heroEnvelope = $('.hero__envelope');
  const paper = $('#paper');
  const scrollCue = $('#scrollCue');
  let opened = false;

  const later = (ms, fn) => setTimeout(fn, ms);

  function handOver(viaKeyboard) {
    // Move the cover envelope onto the hero envelope's spot, then cross-fade.
    const from = envelope.getBoundingClientRect();
    const to = heroEnvelope.getBoundingClientRect();
    const scale = to.width / from.width;
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    envelope.style.setProperty('--flip', `translate(${dx}px, ${dy}px) scale(${scale})`);

    // The paper card starts where the letter is and settles into place.
    const letterBox = letter.getBoundingClientRect();
    const paperBox = paper.getBoundingClientRect();
    paper.style.setProperty('--from-y', `${letterBox.top - paperBox.top}px`);
    paper.style.setProperty('--from-s', String(letterBox.width / paperBox.width));
    void paper.offsetWidth; // commit the starting transform

    root.classList.add('is-handing-over');
    later(1150, () => revealMain(viaKeyboard));
  }

  function revealMain(viaKeyboard) {
    root.classList.remove('is-locked', 'is-handing-over');
    root.classList.add('is-open');
    main.removeAttribute('aria-hidden');
    cover.setAttribute('aria-hidden', 'true');
    cover.hidden = true;
    window.scrollTo(0, 0);

    const fragment = window.invitationFragment || location.hash;
    if (fragment) {
      history.replaceState(history.state, '', location.pathname + location.search + fragment);
      let id;
      try { id = decodeURIComponent(fragment.slice(1)); } catch (_) { id = fragment.slice(1); }
      const target = document.getElementById(id);
      if (target) later(350, () => target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }));
    } else if (viaKeyboard) {
      const heading = $('h1', paper);
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      $$('.reveal').forEach(el => io.observe(el));
    } else {
      $$('.reveal').forEach(el => el.classList.add('is-in'));
    }
  }

  function openInvitation(viaKeyboard) {
    if (opened) return;
    opened = true;
    root.classList.add('is-opening');
    openBtn.setAttribute('aria-expanded', 'true');
    playMusic();

    if (reduceMotion) {
      revealMain(viaKeyboard);
      return;
    }

    const sealBox = seal.getBoundingClientRect();
    envelope.classList.add('is-unsealed');
    later(380, () => {
      envelope.classList.add('is-flapped');
      petals.burst(sealBox.left + sealBox.width / 2, sealBox.top + sealBox.height / 2, 36);
      later(480, () => { flap.style.zIndex = '2'; });
    });
    later(1250, () => envelope.classList.add('is-risen'));
    later(2400, () => handOver(viaKeyboard));
  }

  openBtn.addEventListener('click', e => openInvitation(e.detail === 0));
  openBtn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openInvitation(true);
    }
  });

  window.addEventListener('scroll', () => {
    scrollCue.classList.toggle('is-hidden', window.scrollY > 60);
  }, { passive: true });
  scrollCue.addEventListener('click', () => {
    const details = $('#details');
    if (details) details.scrollIntoView({ behavior: 'smooth' });
  });

  /* ------------------------------------------------------------------
   *  RSVP
   * ------------------------------------------------------------------ */
  const form = $('#rsvpForm');
  const thanks = $('#rsvpThanks');
  const storeKey = `invitezyouai:rsvp:${slug}`;
  let guests = 1;

  function setGuests(n) {
    guests = Math.min(WEDDING.rsvp.maxGuests, Math.max(1, n));
    $('#guestsOut').textContent = String(guests);
  }
  $('#guestsMinus').addEventListener('click', () => setGuests(guests - 1));
  $('#guestsPlus').addEventListener('click', () => setGuests(guests + 1));
  $$('input[name="attending"]', form).forEach(radio => {
    radio.addEventListener('change', () => {
      $('#guestsField').hidden = form.attending.value === 'no';
    });
  });

  function link(label, href, cls) {
    const a = document.createElement('a');
    a.className = cls;
    a.href = href;
    a.textContent = label;
    if (href.startsWith('http')) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    return a;
  }

  function showThanks(data, delivered) {
    form.hidden = true;
    thanks.hidden = false;
    $('#thanksName').textContent = data.name;

    let line = data.attending
      ? (data.guests > 1
        ? `We can’t wait to celebrate with you and your ${data.guests - 1} guest${data.guests > 2 ? 's' : ''}.`
        : 'We can’t wait to celebrate with you.')
      : 'We’ll miss you — thank you for letting us know.';
    if (delivered) line += ' Your RSVP has been sent.';
    else if (WEDDING.rsvp.whatsapp || WEDDING.rsvp.email) line += ' One last step: send it to the couple below.';
    else line += ' Your response is saved on this device.';
    $('#thanksText').textContent = line;

    const actions = $('#thanksActions');
    actions.textContent = '';
    if (!delivered) {
      const message = [
        `Hello ${WEDDING.bride} & ${WEDDING.groom}!`,
        '',
        `RSVP: ${data.attending ? 'Joyfully accepts' : 'Regretfully declines'}${data.attending ? ` (${data.guests} ${data.guests === 1 ? 'guest' : 'guests'})` : ''}`,
        `Name: ${data.name}`,
        data.contact ? `Contact: ${data.contact}` : '',
        data.message ? `Message: ${data.message}` : '',
      ].filter(Boolean).join('\n');

      if (WEDDING.rsvp.whatsapp) {
        actions.append(link('Send on WhatsApp', `https://wa.me/${WEDDING.rsvp.whatsapp}?text=${encodeURIComponent(message)}`, 'btn btn--gold'));
      }
      if (WEDDING.rsvp.email) {
        actions.append(link('Send by email', `mailto:${WEDDING.rsvp.email}?subject=${encodeURIComponent(`RSVP — ${calTitle}`)}&body=${encodeURIComponent(message)}`, 'btn btn--ghost'));
      }
    }
    $('#rsvpEdit').hidden = delivered;
  }

  function fillForm(data) {
    $('#rsvpName').value = data.name || '';
    $('#rsvpContact').value = data.contact || '';
    $('#rsvpMessage').value = data.message || '';
    const attending = data.attending ? 'yes' : 'no';
    $(`input[name="attending"][value="${attending}"]`, form).checked = true;
    $('#guestsField').hidden = !data.attending;
    setGuests(data.guests || 1);
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const error = $('#rsvpError');
    const name = $('#rsvpName').value.trim();
    if (!name) {
      error.textContent = 'Please tell us your name.';
      error.hidden = false;
      $('#rsvpName').focus();
      return;
    }
    error.hidden = true;

    const attending = form.attending.value === 'yes';
    const data = {
      name,
      contact: $('#rsvpContact').value.trim(),
      attending,
      guests: attending ? guests : 0,
      message: $('#rsvpMessage').value.trim(),
      submittedAt: new Date().toISOString(),
    };

    const submit = $('button[type="submit"]', form);
    submit.disabled = true;
    submit.textContent = 'Sending…';

    let delivered = false;
    if (WEDDING.rsvp.endpoint) {
      try {
        const res = await fetch(WEDDING.rsvp.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        delivered = res.ok;
      } catch (err) {
        delivered = false;
      }
    }
    try {
      localStorage.setItem(storeKey, JSON.stringify({ ...data, delivered }));
    } catch (err) { /* private mode: keep it in memory only */ }

    submit.disabled = false;
    submit.textContent = 'Send RSVP';
    showThanks(data, delivered);
    petals.burst(window.innerWidth / 2, window.innerHeight * 0.4, 60);
    if (delivered) toast('RSVP sent — thank you!');
  });

  $('#rsvpEdit').addEventListener('click', () => {
    thanks.hidden = true;
    form.hidden = false;
    $('#rsvpName').focus();
  });

  try {
    const saved = JSON.parse(localStorage.getItem(storeKey) || 'null');
    if (saved && saved.name) {
      fillForm(saved);
      showThanks(saved, Boolean(saved.delivered));
    }
  } catch (err) { /* ignore unreadable storage */ }

  /* ------------------------------------------------------------------
   *  Share
   * ------------------------------------------------------------------ */
  const shareUrl = location.protocol.startsWith('http') ? location.href.split('#')[0] : '';
  const shareText = `${WEDDING.bride} & ${WEDDING.groom} are getting married on ${fullDate}. You’re invited!`;
  $('#waShare').href = `https://wa.me/?text=${encodeURIComponent(`${shareText}${shareUrl ? ` ${shareUrl}` : ''}`)}`;

  $('#shareBtn').addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: calTitle, text: shareText, url: shareUrl || undefined });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl || location.href);
      toast('Invitation link copied');
    } catch (err) {
      toast('Copy the link from your browser’s address bar');
    }
  });
})();
