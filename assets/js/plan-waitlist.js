/* The waitlist for paid plans, in the cards of the home page's pricing
   (_includes/plan-waitlist.html). The Worker side is
   modules/ai/backend/worker/src/waitlist.js in the engine repo. */
(function () {
  var config = {};
  try { config = JSON.parse(document.getElementById('home-config').textContent); } catch (e) { /* defaults below */ }
  var ENDPOINT = config.waitlist || '/waitlist', KEY = config.turnstile || '';
  var TICK = 'Tick the box below to show you are a person, then press Join.';
  var BROKEN = 'The check that keeps out spam did not load. Reload the page and try again.';
  var FAILED = 'Something went wrong at our end, and your email was not saved. Try again in a minute.';
  var BAD_EMAIL = 'That address does not look right. Check it and try again.';

  // The bot check, drawn when a form opens. Most people never see it: it shows
  // a box only when Cloudflare wants a tick, and then the form waits for that.
  function botCheck(box, onToken) {
    var id = null, token = '', tick = false, broken = false, since = 0, waiters = [];
    function flush() { var w = waiters; waiters = []; w.forEach(function (f) { f(); }); }
    function render() {
      if (!KEY || id !== null) return;
      if (!window.turnstile) {                       // the page still loads the script
        since = since || Date.now();
        if (Date.now() - since > 15000) { broken = true; since = 0; flush(); return; }
        setTimeout(render, 200);
        return;
      }
      id = window.turnstile.render(box, {
        sitekey: KEY,
        action: 'waitlist',
        appearance: 'interaction-only',
        theme: 'dark',
        size: 'compact',                             // the only one that fits in a card
        callback: function (t) { token = t; tick = broken = false; onToken(); flush(); },
        'expired-callback': function () { token = ''; },
        'before-interactive-callback': function () { tick = true; flush(); },
        'error-callback': function () { token = ''; broken = true; flush(); return true; }
      });
    }
    // A token works once, and a check that failed can work the next time.
    function again() {
      token = '';
      broken = false;
      if (id === null) render(); else window.turnstile.reset(id);
    }
    return {
      render: render,
      // Resolves to {token} or to {message}: why there is none.
      get: function () {
        return new Promise(function (resolve) {
          var late;
          function answer() {
            clearTimeout(late);
            resolve(!KEY || token ? { token: token } : { message: tick ? TICK : BROKEN });
          }
          if (!KEY || token || tick) return answer();
          if (broken) again();
          waiters.push(answer);
          late = setTimeout(function () { broken = true; flush(); }, 15000);
        });
      },
      again: again,
      end: function () { if (id !== null) window.turnstile.remove(id); }
    };
  }

  document.querySelectorAll('.join').forEach(function (root) {
    var open = root.querySelector('.cta'), form = root.querySelector('form');
    var input = form.querySelector('input'), send = form.querySelector('button');
    var error = root.querySelector('.form-error'), small = root.querySelector('.join-note'), done = root.querySelector('.join-done');
    function say(message) { error.textContent = message || ''; error.hidden = !message; }
    var check = botCheck(root.querySelector('.ts'), function () { if (error.textContent === TICK) say(''); });

    open.addEventListener('click', function () {
      open.hidden = true;
      form.hidden = small.hidden = false;
      input.focus({ preventScroll: true });
      check.render();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (send.disabled) return;
      var email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say(BAD_EMAIL); input.focus(); return; }
      say('');
      send.disabled = true;
      check.get().then(function (c) {
        if (c.message) return c;
        return fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ list: 'plans', plan: root.dataset.plan, email: email, turnstile: c.token })
        }).then(function (res) { return res.json(); }).catch(function () { return null; })
          .then(function (body) { if (body && body.ok) check.end(); else check.again(); return body; });
      }).then(function (body) {
        send.disabled = false;
        if (!(body && body.ok)) { say((body && body.message) || FAILED); return; }
        form.hidden = small.hidden = true;
        done.hidden = false;
        done.focus({ preventScroll: true });
      });
    });
  });
})();
