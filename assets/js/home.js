/* The homepage: the looping reel, the composer's typed examples, and the
   invite-only reply that saves a visitor's idea to the waitlist.
   Plan: modules/ai/docs/design/site_composer_handoff.md in the engine repo.
   The Worker side is modules/ai/backend/worker/src/waitlist.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var config = {};
  try { config = JSON.parse($('home-config').textContent); } catch (e) { /* defaults below */ }
  var IDEAS = (config.ideas && config.ideas.length) ? config.ideas : ['a 3D platformer'];
  var ENDPOINT = config.waitlist || '/waitlist';
  var TS_KEY = config.turnstile || '';

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---- the top bar ------------------------------------------------------------ */
  // Always visible. At the top of the page the mark and the links sit together
  // in the centre; once the page scrolls ('scrolled') they slide apart, the
  // mark to the left edge and the links to the right (the slide is CSS).
  var bar = $('bar'), barGroup = $('bar-right'), barMark = bar && bar.querySelector('.bar-mark');
  if (bar && barGroup && barMark) {
    var barInner = bar.querySelector('.bar-in');
    var onScroll = function () {
      bar.classList.toggle('scrolled', window.scrollY > 24);
    };
    // How far each half travels from its resting place to where the pair,
    // taken as one block, is centred. offsetLeft ignores transforms, so this
    // is the same number whether or not they are currently shifted.
    var measureBar = function () {
      var gap = parseFloat(getComputedStyle(barInner).getPropertyValue('--group-gap')) || 0;
      var markW = barMark.offsetWidth, rightW = barGroup.offsetWidth;
      var start = (barInner.clientWidth - (markW + gap + rightW)) / 2;
      var markShift = Math.max(0, start - barMark.offsetLeft);
      var rightShift = Math.min(0, start + markW + gap - barGroup.offsetLeft);
      bar.style.setProperty('--mark-shift', Math.round(markShift) + 'px');
      bar.style.setProperty('--right-shift', Math.round(rightShift) + 'px');
      if (!bar.classList.contains('ready')) {
        void barInner.offsetWidth;   // settle the shifts first, so only later changes animate
        bar.classList.add('ready');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    // The mark's width changes when its web font arrives, so watch the sizes
    // rather than guess when that is.
    if (window.ResizeObserver) {
      var barWatch = new ResizeObserver(measureBar);
      [barInner, barMark, barGroup].forEach(function (el) { barWatch.observe(el); });
    } else {
      window.addEventListener('resize', measureBar);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureBar);
    }
    onScroll();     // before the first measure: a page reloaded part way down must not animate
    measureBar();
  }

  /* ---- the reel: three short scenes in one looping, silent video ---------- */
  var reel = $('reel');
  var paused = reduce;
  var PLAY = '<path d="M3 1.5v9l7.5-4.5z"/>';
  var PAUSE = '<rect x="1.5" y="1" width="3" height="10" rx=".6"/><rect x="7.5" y="1" width="3" height="10" rx=".6"/>';

  // A browser may refuse to start a video on its own (data saver, low power):
  // the poster then stays, which is the first frame of the reel.
  function startShow() {
    if (!reel) return;
    var p = reel.play();
    if (p && p.catch) p.catch(function () {});
  }
  function stopShow() { if (reel) reel.pause(); }

  /* ---- the light of the reel on the page around it, in a wide window -------- */
  // A copy of the picture, 32 x 18, ten times a second; home.css blurs it. Each
  // copy is laid thinly over the last, so that a cut in the reel is a soft change.
  var glow = $('glow'), light = glow && glow.getContext && glow.getContext('2d');
  if (light && reel && window.matchMedia) {
    var wide = window.matchMedia('(min-width: 1180px)');
    var poster = new Image();
    poster.onload = function () { light.drawImage(poster, 0, 0, 32, 18); };
    poster.src = reel.poster;
    setInterval(function () {
      if (!wide.matches || document.hidden || reel.paused || reel.readyState < 2) return;
      light.globalAlpha = 0.25;
      light.drawImage(reel, 0, 0, 32, 18);
    }, 100);
  }

  /* ---- the composer's typed examples ------------------------------------- */
  var input = $('idea'), ghost = $('ghost'), send = $('send');
  var k = 0, pos = 0, dir = 1, typeTimer = null, typing = false;

  function tick() {
    var s = IDEAS[k];
    if (dir > 0) {
      pos++;
      ghost.textContent = s.slice(0, pos);
      if (pos >= s.length) { dir = -1; return later(3000); }   // hold long enough to read
      return later(55);
    }
    pos--;
    ghost.textContent = s.slice(0, pos);
    if (pos <= 0) { dir = 1; k = (k + 1) % IDEAS.length; return later(500); }
    later(22);
  }
  function later(ms) { typeTimer = setTimeout(tick, ms); }
  function startTyping() {
    if (typing || input.value || paused || document.activeElement === input) return;
    typing = true; ghost.classList.remove('hidden'); pos = 0; dir = 1; ghost.textContent = ''; later(400);
  }
  function stopTyping() { typing = false; clearTimeout(typeTimer); ghost.classList.add('hidden'); }

  // One control pauses everything that moves (WCAG 2.2.2).
  var pauseBtn = $('pause');
  function setPaused(p) {
    paused = p;
    $('pause-icon').innerHTML = p ? PLAY : PAUSE;
    pauseBtn.setAttribute('aria-label', p ? 'Play' : 'Pause');
    if (p) {
      stopShow();
      if (typing) { clearTimeout(typeTimer); typing = false; ghost.textContent = IDEAS[k]; }
    } else {
      startShow();
      stopTyping();
      startTyping();
    }
  }
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });

  input.addEventListener('focus', stopTyping);
  input.addEventListener('blur', function () { if (!input.value) setTimeout(startTyping, 1500); });
  input.addEventListener('input', function () { send.disabled = !input.value.trim(); });
  input.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    // An empty Enter sends nothing: the example has already cleared on focus,
    // and the cursor stays in the field. The example is never a value.
    if (input.value.trim()) submitIdea();
  });
  send.addEventListener('click', submitIdea);

  /* ---- the reply thread ---------------------------------------------------- */
  var idea = '';

  // On the reel the thread has a limited height and scrolls: show its newest line.
  function toNewest() { var t = $('thread'); t.scrollTop = t.scrollHeight; }

  // A reply arrives after a short beat, the way a chat answer does. The dots
  // sit where the reply will appear (just before `anchor`), and go when both
  // the beat and `waitFor` are done. Resolves with what `waitFor` resolved to.
  function typingBeat(anchor, waitFor) {
    var dots = $('dots');
    $('thread').insertBefore(dots, $(anchor));
    dots.classList.remove('hidden');
    toNewest();
    var beat = new Promise(function (r) { setTimeout(r, reduce ? 0 : 700); });
    return Promise.all([beat, waitFor || null]).then(function (out) {
      dots.classList.add('hidden');
      return out[1];
    });
  }

  function submitIdea() {
    var v = input.value.trim();
    if (!v) { input.focus(); return; }
    idea = v;
    stopTyping();
    $('echo').textContent = v;
    $('composer').classList.add('hidden');
    $('thread').classList.remove('hidden');
    typingBeat('r1').then(function () {
      $('r1').classList.remove('hidden');
      renderTurnstile();
      $('email').focus();
    });
  }

  /* ---- the bot check ------------------------------------------------------- */
  // Rendered when the email form appears, in 'interaction-only' mode, so most
  // visitors never see it. The Worker refuses a request without a valid token.
  //
  // Three states matter, because each needs a different sentence:
  //   a token is ready            -> send it
  //   Cloudflare wants a tick     -> say so and keep the form (never time out)
  //   the check could not run     -> say so, and send nothing
  var TICK = 'Tick the box below to show you are a person, then press Save.';
  var BROKEN = 'The check that keeps out spam did not load. Reload the page and try again.';
  var widgetId = null, token = '', needsTick = false, broken = false, waiters = [];
  function renderTurnstile() {
    if (!TS_KEY || widgetId !== null) return;
    if (!window.turnstile) {                       // script still loading
      if (!renderTurnstile.waited) renderTurnstile.waited = Date.now();
      if (Date.now() - renderTurnstile.waited > 15000) { broken = true; flushToken(); return; }
      setTimeout(renderTurnstile, 200);
      return;
    }
    widgetId = window.turnstile.render('#ts', {
      sitekey: TS_KEY,
      action: 'waitlist',
      appearance: 'interaction-only',
      callback: function (t) { token = t; needsTick = false; broken = false; hideError(TICK); flushToken(); },
      'expired-callback': function () { token = ''; },
      'before-interactive-callback': function () { needsTick = true; flushToken(); setTimeout(toNewest, 300); },
      'error-callback': function () { token = ''; broken = true; flushToken(); return true; }
    });
  }
  function flushToken() { var w = waiters; waiters = []; w.forEach(function (r) { r(); }); }
  // Resolves to the token, or to '' with needsTick/broken saying why not.
  function getToken() {
    return new Promise(function (resolve) {
      if (!TS_KEY || token || needsTick || broken) return resolve(token);
      waiters.push(function () { resolve(token); });
      // Without a tick and without an error, a token normally comes in a second
      // or two. Past 15 s something is wrong; say so rather than hang.
      setTimeout(function () { if (!token && !needsTick) broken = true; flushToken(); }, 15000);
    });
  }
  function spendToken() {
    // A token works once. Whatever the answer, the next try needs a new one.
    token = '';
    broken = false;
    if (widgetId !== null && window.turnstile) window.turnstile.reset(widgetId);
  }

  /* ---- saving the idea ---------------------------------------------------- */
  var GENERIC = 'Something went wrong at our end, and your idea was not saved. Try again in a minute.';
  var form = $('email-form'), emailInput = $('email'), saveBtn = $('save'), errorLine = $('form-error');

  function showError(message) {
    errorLine.textContent = message;
    errorLine.classList.remove('hidden');
    toNewest();
  }
  function hideError(onlyIf) {
    if (!onlyIf || errorLine.textContent === onlyIf) errorLine.classList.add('hidden');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = emailInput.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('That address does not look right. Check it and try again.');
      emailInput.focus();
      return;
    }
    errorLine.classList.add('hidden');
    if (TS_KEY && !token && needsTick) {           // Cloudflare is waiting for a tick
      showError(TICK);
      return;
    }
    saveBtn.disabled = true;

    var saved = getToken().then(function (t) {
      // No token: tell the person what to do instead of sending a request the
      // Worker is certain to refuse.
      if (TS_KEY && !t) return { ok: false, message: needsTick ? TICK : BROKEN, local: true };
      return fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sentence: idea, email: email, turnstile: t })
      }).then(function (res) {
        return res.json().catch(function () { return null; });
      });
    }).catch(function () { return null; }).then(function (body) {
      if (!(body && body.local)) spendToken();   // a token that was never sent is still good
      return body;
    });

    form.classList.add('hidden');
    $('email-echo').textContent = email;
    $('me2').classList.remove('hidden');

    typingBeat('r2', saved).then(function (body) {
      saveBtn.disabled = false;
      if (body && body.ok) {
        $('r2').classList.remove('hidden');
        toNewest();
        return;
      }
      // Put the form back where it was, say what went wrong, keep the address.
      $('me2').classList.add('hidden');
      form.classList.remove('hidden');
      showError((body && body.message) || GENERIC);
      emailInput.focus();
    });
  });

  /* ---- Let your agent install it ------------------------------------------------ */
  // It copies a line for the person's own AI agent. For 3 seconds the button itself
  // says that it is copied, and where it goes.
  var copyBtn = $('copy-prompt');
  var copyLabel = $('copy-prompt-label');
  var copyWords = copyLabel.textContent;
  var note = $('download-note');
  var copyTimer;

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var box = document.createElement('textarea');
      box.value = text;
      box.style.position = 'fixed';
      box.style.opacity = '0';
      document.body.appendChild(box);
      box.select();
      var ok = document.execCommand('copy');
      box.remove();
      copyBtn.focus();
      if (ok) resolve(); else reject();
    });
  }

  copyBtn.addEventListener('click', function () {
    copyText(copyBtn.dataset.prompt).then(function () {
      copyBtn.classList.add('done');
      copyLabel.textContent = 'Copied. Paste it into your agent';
      note.textContent = '';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyBtn.classList.remove('done');
        copyLabel.textContent = copyWords;
      }, 3000);
    }, function () {
      // The line stays, because the person has to copy it by hand.
      note.textContent = copyBtn.dataset.prompt;
    });
  });

  /* ---- start ------------------------------------------------------------------ */
  if (reduce) {
    setPaused(true);
    ghost.classList.remove('hidden');
    ghost.textContent = IDEAS[0];
  } else {
    startShow();
    startTyping();
  }
})();
