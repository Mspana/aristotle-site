/* The advent calendar (advent.html). Builds the 24 windows from _data/advent.yml,
   opens the ones whose day has come, and shows a day large when it is clicked. */
(function () {
  "use strict";
  var data = JSON.parse(document.getElementById("advent-data").textContent);
  var $ = function (id) { return document.getElementById(id); };
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MONTH = new Date(data.year, data.month - 1, 1).toLocaleDateString("en-US", { month: "long" });

  /* The visitor's own date decides. On this machine ?day=20 tries another one. */
  var now = new Date(), first = new Date(data.year, data.month - 1, 1);
  var today = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - first) / 864e5 + 1.5);
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (local && /[?&]day=(\d+)/.test(location.search)) today = +RegExp.$1;

  var KEY = "advent-" + data.year, seen = {};
  try { seen = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function remember(n) { seen[n] = 1; try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {} }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function theme(d) { return atob(d.theme); }

  /* ---- the windows ------------------------------------------------------- */
  var wins = data.days.map(function (d) {
    var li = el("li", "win"), b = el("button"), room = el("span", "room");
    b.type = "button";
    li.append(el("span", "halo"), el("span", "frame"), el("span", "sill"));
    var w = { d: d, li: li, button: b, open: false, canvas: null, visible: true };
    ["leaf-l", "leaf-r"].forEach(function (c) { var s = el("span", c); s.append(el("b", "", d.day)); b.append(s); });
    b.prepend(room); w.room = room;
    li.append(b, el("span", "plate", d.day));
    if (d.day === today) li.classList.add("today");
    if (d.day > today) li.classList.add("shut");
    label(w);
    b.addEventListener("click", function () { press(w); });
    $("windows").append(li);
    return w;
  });

  function label(w) {
    var s = MONTH + " " + w.d.day;
    if (w.open) s += ": " + theme(w.d) + (w.d.game ? ". " + w.d.game : "") + (w.d.note ? ". " + w.d.note : "");
    else s += w.d.day > today ? ", closed" : ", open this window";
    w.button.setAttribute("aria-label", s);
  }

  function open(w) {
    if (w.open) return;
    w.open = true;
    if (w.d.image) { var i = el("img"); i.src = w.d.image; i.alt = ""; w.room.append(i); }
    else { w.canvas = el("canvas"); w.room.append(w.canvas); AdventScenes.draw(w.canvas, w.d.day, 1, true); }
    /* The name, and under it the note, which shows on hover. */
    var t = el("span", "theme"); t.append(el("span", "name", w.d.game || theme(w.d)));
    if (w.d.note) { var n = el("span", "note"); n.append(el("span", "", w.d.note)); t.append(n); w.li.classList.add("noted"); }
    w.button.append(t);
    void w.li.offsetWidth;
    w.li.classList.add("open"); label(w); remember(w.d.day);
  }

  function press(w) {
    if (w.d.day > today) {
      w.li.classList.remove("knock"); void w.li.offsetWidth; w.li.classList.add("knock");
      return say("Opens " + MONTH + " " + w.d.day);
    }
    if (w.open) return show(w.d.day);
    open(w); setTimeout(function () { show(w.d.day); }, still ? 0 : 1150);
  }

  var sayTimer;
  function say(text) { $("say").textContent = text; $("say").classList.add("on"); clearTimeout(sayTimer); sayTimer = setTimeout(function () { $("say").classList.remove("on"); }, 2200); }

  /* Past days open by themselves, one after the other. Today's waits for a
     click, until it has had one. */
  var ready = wins.filter(function (w) { return w.d.day < today || (w.d.day === today && seen[today]); });
  ready.forEach(function (w, i) { if (still) open(w); else setTimeout(function () { open(w); }, 450 + i * 130); });

  /* ---- one day, large ------------------------------------------------------ */
  var dlg = $("day"), big = null, current = 0;
  function show(n) {
    var w = wins[n - 1]; if (!w || n > today) return;
    open(w); current = n;
    var d = w.d, v = $("day-view"), m; v.textContent = ""; big = null;
    if (d.video) { m = el("video"); m.src = d.video; m.muted = m.loop = m.autoplay = m.playsInline = true; if (d.image) m.poster = d.image; }
    else if (d.image) { m = el("img"); m.src = d.image; m.alt = d.game || ""; }
    else { m = big = el("canvas"); }
    v.append(m);
    $("day-date").textContent = MONTH + " " + n;
    $("day-theme").textContent = theme(d);
    $("day-game").textContent = d.game || "";
    $("day-note").textContent = d.note || "";
    var links = $("day-links"); links.textContent = "";
    if (d.play) { m = el("a", "go", "Play"); m.href = d.play; links.append(m); }
    if (d.post) { m = el("a", "", "Read about it"); m.href = d.post; links.append(m); }
    $("day-prev").disabled = n <= 1; $("day-next").disabled = n >= Math.min(today, 24);
    if (!dlg.open) dlg.showModal();
    history.replaceState(null, "", "#" + n);
    if (big) AdventScenes.draw(big, n, 1);
  }
  $("day-prev").addEventListener("click", function () { show(current - 1); });
  $("day-next").addEventListener("click", function () { show(current + 1); });
  $("day-close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft" && !$("day-prev").disabled) show(current - 1);
    if (e.key === "ArrowRight" && !$("day-next").disabled) show(current + 1);
  });
  dlg.addEventListener("close", function () { $("day-view").textContent = ""; big = null; history.replaceState(null, "", location.pathname + location.search); });
  var asked = parseInt(location.hash.slice(1), 10);
  if (asked >= 1 && asked <= Math.min(today, 24)) show(asked);

  /* ---- the sky: stars, snow and smoke -------------------------------------- */
  var sky = $("sky"), ctx = sky.getContext("2d"), W = 0, H = 0, R = 1, stars = [], flakes = [];
  function size() {
    R = Math.min(window.devicePixelRatio || 1, 1.5); W = sky.clientWidth; H = sky.clientHeight;
    sky.width = W * R; sky.height = H * R;
    var i; stars = []; flakes = [];
    for (i = 0; i < W / 9; i++) stars.push([Math.random() * W, Math.pow(Math.random(), 1.5) * 430, 0.4 + Math.random() * 0.9, Math.random() * 6]);
    for (i = 0; i < Math.min(260, W * H / 7000); i++) flakes.push([Math.random() * W, Math.random() * H, 0.8 + Math.random() * 2.1, Math.random() * 6]);
  }
  function chimney() {
    var c = document.querySelector(".chimney").getBoundingClientRect(), s = sky.getBoundingClientRect();
    return [c.left + c.width / 2 - s.left, c.top - s.top - 10];
  }
  function paint(t) {
    ctx.setTransform(R, 0, 0, R, 0, 0); ctx.clearRect(0, 0, W, H);
    var house = document.querySelector(".house").getBoundingClientRect(), s = sky.getBoundingClientRect(), hl = house.left - s.left - 30, hr = house.right - s.left + 30, ht = house.top - s.top, i, p, c = chimney();
    ctx.fillStyle = "#fff6dd";
    stars.forEach(function (a) { if (a[1] > ht && a[0] > hl && a[0] < hr) return; ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.4 + a[3]); ctx.beginPath(); ctx.arc(a[0], a[1], a[2], 0, 7); ctx.fill(); });
    for (i = 0; i < 9; i++) { p = (t * 0.11 + i / 9) % 1; ctx.globalAlpha = 0.17 * (1 - p) * Math.min(1, p * 8); ctx.fillStyle = "#cfd8e4"; ctx.beginPath(); ctx.arc(c[0] + p * 74 + Math.sin(t * 0.7 + i) * 5 * p, c[1] - p * 58, 6 + p * 17, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#fff";
    flakes.forEach(function (f) {
      var y = (f[1] + t * (16 + f[2] * 15)) % H, x = (f[0] + Math.sin(t * 0.6 + f[3]) * 16 + t * 5) % W;
      ctx.globalAlpha = 0.28 + f[2] * 0.2; ctx.beginPath(); ctx.arc(x, y, f[2], 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  size(); window.addEventListener("resize", size);
  if (window.ResizeObserver) new ResizeObserver(function () { if (sky.clientHeight !== H || sky.clientWidth !== W) size(); }).observe($("advent"));

  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { wins[+e.target.dataset.n].visible = e.isIntersecting; }); }, { rootMargin: "60px" });
    wins.forEach(function (w, i) { w.li.dataset.n = i; io.observe(w.li); });
  }

  /* 30 frames a second is enough for paper shapes, and it is half the work. */
  var last = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (ms - last < 30) return; last = ms;
    var t = ms / 1000;
    if (big) { AdventScenes.draw(big, current, t); return; }
    if (dlg.open) return;
    paint(t);
    wins.forEach(function (w) { if (w.canvas && w.visible) AdventScenes.draw(w.canvas, w.d.day, t + w.d.day * 0.7, true); });
  }
  if (still) { paint(1); } else requestAnimationFrame(frame);
})();
