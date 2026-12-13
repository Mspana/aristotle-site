/* The calendar's windows: one small looping animation for each day.

   Every scene is a shadow play: dark shapes in front of a lit room. A scene is
   [top colour, bottom colour, draw(c, t, X)]. The origin is the middle of the
   window, the window is 100 units high, and X is half its width in those units.
   c.ink is the silhouette colour, c.lit the bright accent. t is in seconds. */
(function () {
  "use strict";
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
  var INK = "#1b1110", LIT = "#fff3d2";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function rnd(i) { var s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }

  function disc(c, x, y, r, f) { c.fillStyle = f || INK; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); }
  function box(c, x, y, w, h, f, r) {
    c.fillStyle = f || INK; c.beginPath();
    if (r && c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
    c.fill();
  }
  function line(c, pts, w, f) {
    c.strokeStyle = f || INK; c.lineWidth = w; c.lineCap = c.lineJoin = "round";
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  }
  function poly(c, pts, f) {
    c.fillStyle = f || INK; c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); c.fill();
  }
  function ground(c, X, y) { box(c, -X - 1, y, 2 * X + 2, 90 - y); }
  function person(c, x, y, s, stride) {           /* feet at (x, y) */
    var a = sin(stride || 0) * 3.4 * s;
    line(c, [x, y - 9 * s, x + a, y], 2.6 * s);
    line(c, [x, y - 9 * s, x - a, y], 2.6 * s);
    line(c, [x, y - 10 * s, x, y - 16 * s], 5 * s);
    disc(c, x, y - 22 * s, 3.6 * s);
  }
  function pine(c, x, y, s) {
    for (var i = 0; i < 3; i++) poly(c, [x - (9 - i * 2) * s, y - i * 7 * s, x + (9 - i * 2) * s, y - i * 7 * s, x, y - (12 + i * 7) * s]);
  }

  var S = {};

  S[1] = ["#f6c36a", "#d9752f", function (c, t, X) {
    var p = mod(t, 1.5) / 1.5, down = p < 0.16 ? sin(p / 0.16 * Math.PI) : 0;
    var air = p > 0.08 && p < 0.8 ? (p - 0.08) / 0.72 : 0;
    ground(c, X, 36);
    box(c, -22, 27, 44, 10, INK, 3);
    box(c, -16, 19 + down * 6, 32, 12, "#b5301f", 4);
    person(c, 0, 19 + down * 6 - sin(air * Math.PI) * 34, 1, air ? 1.4 : 0);
  }];

  S[2] = ["#2a3f73", "#7a4b86", function (c, t, X) {
    var r = [20, 31, 43], v = [1.5, -0.85, 0.5], z = [3.2, 5, 3.8], i, a, x, y;
    for (i = 0; i < 70; i++) disc(c, (rnd(i) * 2 - 1) * X, rnd(i + 90) * 100 - 50, 0.3 + rnd(i + 40) * 0.5, "rgba(255,243,210,.5)");
    c.save(); c.rotate(-0.28);
    for (i = 0; i < 3; i++) { c.strokeStyle = "rgba(255,243,210,.28)"; c.lineWidth = 0.5; c.beginPath(); c.ellipse(0, 0, r[i], r[i] * 0.42, 0, 0, TAU); c.stroke(); }
    function planets(front) {
      for (i = 0; i < 3; i++) {
        a = t * v[i] + i * 2; if ((sin(a) > 0) !== front) continue;
        x = cos(a) * r[i]; y = sin(a) * r[i] * 0.42;
        disc(c, x, y, z[i] * (1 + 0.18 * sin(a)));
        if (i === 1) disc(c, x + cos(t * 4) * 8, y + sin(t * 4) * 3.2, 1.2, LIT);
      }
    }
    planets(false); disc(c, 0, 0, 12, "rgba(255,220,140,.25)"); disc(c, 0, 0, 9, "#ffd98a"); planets(true);
    c.restore();
  }];

  S[3] = ["#8fd0c4", "#3f8f92", function (c, t, X) {
    var P = 5, p = mod(t, P), up = p > P / 2, q = mod(p, P / 2), i, h, d;
    box(c, -X, 40, 2 * X, 50); box(c, -X, -52, 2 * X, 12);
    for (i = 0; i < 5; i++) {
      d = clamp((q - i * 0.12) / 0.75, 0, 1); h = d < 1 ? d * d : 1;
      var s = 5 + i % 3 * 1.6, y0 = 40 - s, y = up ? y0 - h * 2 * y0 : -y0 + h * 2 * y0;
      if (d === 1) { var b = (q - i * 0.12 - 0.75); y += (up ? 1 : -1) * abs(sin(b * 9)) * 9 * Math.exp(-b * 4.5); }
      c.save(); c.translate((i - 2) * Math.min(14, X / 3.1), y); c.rotate(d < 1 ? d * (i % 2 ? 1 : -1) * Math.PI : 0);
      if (i % 2) disc(c, 0, 0, s); else box(c, -s, -s, 2 * s, 2 * s, INK, 1.5); c.restore();
    }
    poly(c, up ? [0, -32, -4, -26, 4, -26] : [0, 32, -4, 26, 4, 26], "rgba(255,243,210,.55)");
  }];

  S[4] = ["#4a1712", "#a5311a", function (c, t, X) {
    var P = 1.1, g = 34, k = Math.floor(t / P), p = t / P - k, i, x, yy;
    function top(n) { return 8 + rnd(n) * 16; }
    var cam = (k + ease(p)) * g, a = top(k), b = top(k + 1);
    for (i = -3; i < 5; i++) { x = (k + i) * g - cam; yy = top(k + i); box(c, x - 9, yy, 18, 7, INK, 1.5); box(c, x - 5, yy + 6, 10, 60); }
    person(c, 0, a + (b - a) * ease(p) - sin(p * Math.PI) * 24, 0.95, 1.3);
    for (var l = 0; l < 2; l++) {
      c.fillStyle = l ? "#ffd36b" : "#ff7a2b"; c.beginPath(); c.moveTo(-X, 90);
      for (x = -X; x <= X + 2; x += 2) c.lineTo(x, 33 + l * 7 + sin(x * 0.13 + t * (l ? -2 : 1.6) - cam * 0.02) * 2.2);
      c.lineTo(X, 90); c.fill();
    }
    for (i = 0; i < 8; i++) { p = mod(t * 0.4 + rnd(i), 1); disc(c, (rnd(i + 8) * 2 - 1) * X, 34 - p * 50, 0.9 * (1 - p), "#ffd36b"); }
  }];

  S[5] = ["#f3e0a0", "#8fb46a", function (c, t, X) {
    var P = 9, p = mod(t, P) / P, g = ease(p / 0.55) * (1 - ease((p - 0.93) / 0.07)), H = 66 * g, pts = [], i, n = 24;
    function sx(v) { return sin(v * 3.2 + 0.4) * 7 * v + sin(t * 1.3) * 2.4 * v * v; }
    for (i = 0; i <= n; i++) pts.push(sx(i / n * g), 36 - i / n * H);
    line(c, pts, 2.6, "#20351f");
    for (i = 1; i < 7; i++) {
      var v = i / 7.4, s = ease((g - v) * 5); if (s <= 0) continue;
      c.save(); c.translate(sx(v), 36 - v * 66); c.scale(i % 2 ? s : -s, s); c.rotate(-0.5 + sin(t * 1.3 + i) * 0.06);
      c.fillStyle = "#20351f"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(8, -9, 19, -1); c.quadraticCurveTo(9, 5, 0, 0); c.fill(); c.restore();
    }
    var f = ease((g - 0.9) * 10);
    if (f > 0) { for (i = 0; i < 7; i++) disc(c, sx(g) + cos(i / 7 * TAU + t * 0.2) * 6 * f, 36 - H + sin(i / 7 * TAU + t * 0.2) * 6 * f, 4 * f, "#c8452f"); disc(c, sx(g), 36 - H, 3.4 * f, LIT); }
    ground(c, X, 36);
  }];

  S[6] = ["#f2c077", "#8a4a2c", function (c, t, X) {
    var a = sin(t * 1.5) * 0.55, lx = sin(a) * 30, ly = -50 + cos(a) * 30, i;
    var g = c.createRadialGradient(lx, ly, 2, lx, ly, 85);
    g.addColorStop(0, "rgba(255,240,190,.95)"); g.addColorStop(1, "rgba(60,20,10,.75)"); c.fillStyle = g; c.fillRect(-X, -60, 2 * X, 140);
    ground(c, X, 40);
    [[-15, 14, 7], [4, 24, 5], [19, 10, 8]].forEach(function (o) {
      var x = o[0] * Math.min(1, X / 30), far = 3.2, k;
      k = [x - o[2] / 2, 40 - o[1], x + o[2] / 2, 40 - o[1]];
      poly(c, [x - o[2] / 2, 40, x + o[2] / 2, 40, k[2] + (k[2] - lx) * far, k[3] + (k[3] - ly) * far, k[0] + (k[0] - lx) * far, k[1] + (k[1] - ly) * far], "rgba(27,17,16,.34)");
      box(c, x - o[2] / 2, 40 - o[1], o[2], o[1] + 1, INK, 1);
    });
    line(c, [0, -52, lx, ly], 0.8); poly(c, [lx - 7, ly + 3, lx + 7, ly + 3, lx + 2, ly - 4, lx - 2, ly - 4]); disc(c, lx, ly + 3.5, 2.6, LIT);
  }];

  S[7] = ["#f0a9a0", "#a8506a", function (c, t, X) {
    var P = 7, p = mod(t, P), i, n = 6, out = ease((p - 6.2) / 0.8);
    ground(c, X, 38);
    for (i = 0; i < n; i++) {
      var d = (p - i * 0.85) / 0.5; if (d < 0) continue; d = clamp(d, 0, 1);
      var w = 30 - i * 2.2, off = (rnd(i + 3) - 0.5) * 8, y = 38 - (i + 1) * 11, sway = sin(t * 2.4) * i * 0.35;
      c.save(); c.translate(off + sway + out * 90 * (i % 2 ? 1 : -1), y - (1 - d * d) * 80); c.rotate(sway * 0.01 + out * (i % 2 ? 1 : -1));
      box(c, -w / 2, 0.5, w, 10, i % 3 === 1 ? "#5a1f2c" : INK, 1.5); c.restore();
    }
  }];

  S[8] = ["#6a7fc0", "#3a2f66", function (c, t, X) {
    var i, p;
    c.save(); c.translate(0, 8);
    for (i = 0; i < 5; i++) { p = mod(t * 0.32 + i / 5, 1); c.strokeStyle = "rgba(255,243,210," + (0.75 * (1 - p)) + ")"; c.lineWidth = 2.4 * (1 - p) + 0.4; c.beginPath(); c.arc(0, 0, 8 + p * 62, 0, TAU); c.stroke(); }
    c.restore();
    for (i = 4; i >= 0; i--) { c.globalAlpha = i ? 0.28 - i * 0.05 : 1; person(c, i * 5.5 * sin(t * 0.8), 36, 1.35, 0); c.globalAlpha = 1; }
    ground(c, X, 36);
  }];

  S[9] = ["#9fd3e6", "#5b86b8", function (c, t, X) {
    var R = 22, i, a;
    for (i = 0; i < 3; i++) { var x = mod(t * (3 + i) + i * 40, 2 * X + 40) - X - 20; [0, 5, 10].forEach(function (o, k) { disc(c, x + o, -30 + i * 12, 3 + (k === 1 ? 1.6 : 0), "rgba(255,255,255,.5)"); }); }
    c.save(); c.translate(0, 8); c.rotate(t * 0.45); disc(c, 0, 0, R);
    for (i = 0; i < 9; i++) {
      a = i / 9 * TAU; c.save(); c.rotate(a); c.translate(0, -R + 0.8);
      if (i % 3 === 0) { box(c, -4, -7, 8, 8); poly(c, [-5.6, -7, 5.6, -7, 0, -13]); box(c, -1.4, -5, 2.8, 3, "#ffd98a"); }
      else pine(c, 0, 0.6, 0.36 + rnd(i) * 0.16);
      c.restore();
    }
    c.restore(); person(c, 0, -14, 0.5, t * 7);
  }];

  S[10] = ["#e9d3a4", "#a3764a", function (c, t, X) {
    var P = 5.5, p = mod(t, P) / P, k = p < 0.12 ? 0 : p < 0.36 ? (p - 0.12) / 0.24 : p < 0.5 ? 1 : 1 - ease((p - 0.5) / 0.3), i, j;
    k = clamp(k, 0, 1); var back = p >= 0.5 && p < 0.82;
    ground(c, X, 36);
    for (i = 0; i < 5; i++) for (j = 0; j < 4; j++) {
      var w = [13, 8, 17, 21, 13][i], n = i * 4 + j, x = (j - 1.5) * w / 4, y = -6 + i * 8.4;
      var fx = x + (x * 2.6 + (rnd(n) - 0.5) * 26) * k, fy = y + (36 - y - rnd(n + 5) * 3) * k * k - sin(k * Math.PI) * (12 + rnd(n + 9) * 16);
      c.save(); c.translate(fx, fy); c.rotate((rnd(n + 3) - 0.5) * 7 * k); box(c, -w / 8 - 0.15, -4.3, w / 4 + 0.3, 8.6, i === 2 ? "#8a2f20" : INK); c.restore();
    }
    if (back) { c.globalAlpha = 0.5 + 0.5 * sin(t * 12); poly(c, [-2, -36, -2, -26, -10, -31], LIT); poly(c, [7, -36, 7, -26, -1, -31], LIT); c.globalAlpha = 1; }
  }];

  S[11] = ["#f5b8c4", "#7d5aa6", function (c, t, X) {
    var k, s, gap = 34, v = t * 22, L = Math.min(X * 0.5, 22);
    line(c, [0, -60, 0, 80], 0.8, "rgba(27,17,16,.5)");
    function side(n) { return rnd(n) > 0.5 ? 1 : -1; }
    var f = v / gap, n0 = Math.floor(f), q = ease((f - n0 - 0.35) / 0.4), pos = side(n0) * -1 * (1 - q) + side(n0 + 1) * -1 * q;
    for (k = n0 - 2; k < n0 + 4; k++) { var y = 24 - (k + 0.15) * gap + v; for (s = -1; s <= 1; s += 2) box(c, s * (L + side(k) * L * 0.45) - L * 0.42, y - 3, L * 0.84, 6, INK, 1.5); }
    for (s = -1; s <= 1; s += 2) { for (k = 1; k < 6; k++) disc(c, s * (L + pos * L * 0.45), 24 + k * 4, 3 - k * 0.5, "rgba(255,243,210,.22)"); disc(c, s * (L + pos * L * 0.45), 24, 4, LIT); }
  }];

  S[12] = ["#ffb347", "#e0452c", function (c, t, X) {
    var i, x, v = t * 130;
    disc(c, X * 0.35, -8, 17, "#ffe3a3");
    for (i = -1; i < 2 * X / 26 + 2; i++) { x = i * 26 - mod(v * 0.12, 26) - X; poly(c, [x, 33, x + 13, 13 + rnd(i + Math.floor(v * 0.12 / 26)) * 9, x + 30, 33], "rgba(90,20,20,.45)"); }
    ground(c, X, 33);
    for (i = 0; i < 2 * X / 44 + 2; i++) box(c, i * 44 - mod(v, 44) - X, 41, 22, 2, "#ffcf7a");
    for (i = 0; i < 2; i++) { x = X + 10 - mod(v * 0.8 + i * (X + 30), 2 * X + 60); box(c, x, -14, 1.6, 48); box(c, x - 7, -14, 9, 1.4); }
    c.save(); c.translate(sin(t * 1.7) * 3 - 2, 30.4 + sin(t * 31) * 0.35);
    poly(c, [-21, -3, -20, -9, -9, -10, -3, -16, 8, -16, 14, -9, 22, -6, 22, -2]); poly(c, [-6, -10, -2, -14.4, 3, -14.4, 3, -10], "#ffcf7a"); poly(c, [4.4, -10, 4.4, -14.4, 7.4, -14.4, 11, -10], "#ffcf7a");
    disc(c, -12, -2, 4.6); disc(c, 13, -2, 4.6); disc(c, -12, -2, 1.8, "#ffcf7a"); disc(c, 13, -2, 1.8, "#ffcf7a"); c.restore();
    for (i = 0; i < 9; i++) { x = X + 30 - mod(v * (1.6 + rnd(i)) + rnd(i + 4) * 300, 2 * X + 80); box(c, x, -42 + i * 7.6, 16 + rnd(i) * 16, 0.7, "rgba(255,243,210,.7)"); }
  }];

  S[13] = ["#bfe0b0", "#4f8a6a", function (c, t, X) {
    var P = 6.5, p = mod(t, P), n = Math.max(7, Math.floor(2 * X / 9)), i, g = 2 * (X - 8) / (n - 1), back = ease((p - 5.4) / 0.8);
    ground(c, X, 36);
    for (i = 0; i < n; i++) {
      var d = clamp((p - 0.4 - i * 3 / n) / 0.35, 0, 1), a = d * d * (i === n - 1 ? 1.5 : 1.06) * (1 - back);
      c.save(); c.translate(-X + 8 + i * g + 1.6, 36); c.rotate(a); box(c, -3.2, -24, 3.2, 24.5, i === n - 1 ? "#8a2f20" : INK, 0.8); c.restore();
    }
    var b = clamp(p / 0.4, 0, 1); disc(c, -X - 6 + b * 9, 14, 4 * (1 - back));
  }];

  S[14] = ["#f7d98b", "#e58a6b", function (c, t, X) {
    var a = 0.5 + 0.5 * sin(t * 1.1), L = Math.min(X * 0.46, 26);
    ground(c, X, 38); person(c, -L, 38, 0.55 + a * 2.1, 0.5); person(c, L, 38, 0.55 + (1 - a) * 2.1, 0.5);
  }];

  S[15] = ["#2f8fa6", "#0c2f4f", function (c, t, X) {
    var i, p, y = sin(t * 0.8) * 4, x = sin(t * 0.35) * X * 0.25;
    poly(c, [x + 12, y, X + 40, y - 8, X + 40, y + 46], "rgba(255,243,190,.28)");
    for (i = 0; i < 4; i++) { p = mod(t * (0.05 + rnd(i) * 0.05) + rnd(i + 6), 1); var fx = X + 10 - p * (2 * X + 20), fy = -34 + i * 17; c.fillStyle = "rgba(8,24,40,.75)"; c.beginPath(); c.ellipse(fx, fy, 4.2, 1.9, 0, 0, TAU); c.fill(); poly(c, [fx + 3, fy, fx + 7, fy - 2.4, fx + 7, fy + 2.4], "rgba(8,24,40,.75)"); }
    c.fillStyle = INK; c.beginPath(); c.ellipse(x, y, 16, 8, 0, 0, TAU); c.fill(); box(c, x - 5, y - 13, 9, 7, INK, 2); line(c, [x + 1, y - 13, x + 1, y - 18, x + 5, y - 18], 1.4);
    line(c, [x - 18, y - 5 * cos(t * 14), x - 18, y + 5 * cos(t * 14)], 1.6); line(c, [x - 15, y, x - 18, y], 1.4);
    disc(c, x + 6, y - 0.5, 3, "#ffd98a"); disc(c, x - 3, y - 0.5, 2.2, "#ffd98a");
    for (i = 0; i < 9; i++) { p = mod(t * 0.35 + i / 9, 1); c.strokeStyle = "rgba(255,255,255," + 0.6 * (1 - p) + ")"; c.lineWidth = 0.6; c.beginPath(); c.arc(x - 20 - p * 10 + sin(p * 9 + i) * 2, y - p * 46, 0.8 + p * 1.6, 0, TAU); c.stroke(); }
    c.fillStyle = "#061a2c"; c.beginPath(); c.moveTo(-X, 90); for (i = -X; i <= X + 3; i += 3) c.lineTo(i, 41 + sin(i * 0.21 + 1) * 2.4 + sin(i * 0.08) * 3); c.lineTo(X, 90); c.fill();
    for (i = 0; i < 6; i++) { var wx = -X + (i + 0.5) * X / 3, pts = []; for (p = 0; p <= 6; p++) pts.push(wx + sin(t + p * 0.7 + i) * p * 0.5, 43 - p * 2.4 * (0.7 + rnd(i))); line(c, pts, 1.5, "#061a2c"); }
  }];

  S[16] = ["#1f2b4d", "#34304f", function (c, t, X) {
    var i, a = sin(t * 0.7), lit = [];
    disc(c, X * 0.55, -34, 6, "#f6ecc9"); disc(c, X * 0.55 - 3, -35.5, 5, "#222c4e");
    for (i = 0; i < 4; i++) { var bx = -X + i * X / 2 + 1, bh = 34 + rnd(i + 2) * 22; box(c, bx, 36 - bh, X / 2 - 2, bh + 1, "#151326"); lit.push([bx, 36 - bh, X / 2 - 2, bh]); }
    lit.forEach(function (b, n) { for (var r = 0; r < 3; r++) for (var q = 0; q < 2; q++) { var on = rnd(n * 9 + r * 3 + q + Math.floor(t / 3 + rnd(n + r + q) * 3)) > 0.72; box(c, b[0] + b[2] * (0.2 + q * 0.4), b[1] + 5 + r * 8, b[2] * 0.2, 4, on ? "#ffd98a" : "#24213c"); } });
    var x = a * X * 0.6, dir = cos(t * 0.7) > 0 ? 1 : -1;
    poly(c, [x + dir * 4, 25, x + dir * 46, 15, x + dir * 46, 40], "rgba(255,230,160,.4)");
    person(c, x, 38, 0.95, t * 5); line(c, [x, 25, x + dir * 5, 25], 1.8); ground(c, X, 38);
  }];

  S[17] = ["#f7c9a0", "#c77c86", function (c, t, X) {
    var x = mod(t * 9, 2 * X + 30) - X - 15, i;
    function half() { disc(c, X * 0.3, -20, 9, LIT); for (i = 0; i < 5; i++) pine(c, -X + (i + 0.4) * X / 2.2, 0, 0.75 + rnd(i + 1) * 0.6); person(c, x, 0, 0.9, t * 6); }
    half();
    c.save(); c.beginPath(); c.rect(-X, 0, 2 * X, 80); c.clip(); c.fillStyle = "#6d5a86"; c.fillRect(-X, 0, 2 * X, 80);
    c.globalAlpha = 0.62; c.transform(1, 0, 0, -1, sin(t * 2) * 0.6, 0); half(); c.restore();
    for (i = 0; i < 7; i++) line(c, [(rnd(i) * 2 - 1) * X + sin(t + i) * 4, 6 + i * 6, (rnd(i) * 2 - 1) * X + 14 + sin(t + i) * 4, 6 + i * 6], 0.6, "rgba(255,243,210,.4)");
    line(c, [-X, 0, X, 0], 1.2);
  }];

  S[18] = ["#cfe2ee", "#7fa3c4", function (c, t, X) {
    var v = t * 26, x, i;
    function hill(w) { return 24 + sin(w * 0.055) * 7 + sin(w * 0.021 + 1) * 5; }
    for (i = 0; i < 4; i++) { x = X + 12 - mod(v * 0.3 + i * 34, 2 * X + 40); pine(c, x, 24, 0.9); }
    c.fillStyle = INK; c.beginPath(); c.moveTo(-X, 90); for (x = -X; x <= X + 2; x += 2) c.lineTo(x, hill(x + v)); c.lineTo(X, 90); c.fill();
    var y1 = hill(v - 10), y2 = hill(v + 10), vy = hill(v + 4) - hill(v - 4);
    c.save(); c.translate(0, (y1 + y2) / 2); c.rotate(Math.atan2(y2 - y1, 20));
    box(c, -17, -20, 21, 16, INK, 1); poly(c, [5, -4, 5, -16, 12, -16, 17, -10, 17, -4]); box(c, 7.4, -13.6, 4, 4, "#dcecf5"); disc(c, -10, -3.4, 4); disc(c, 10.5, -3.4, 4); disc(c, -10, -3.4, 1.5, "#dcecf5"); disc(c, 10.5, -3.4, 1.5, "#dcecf5");
    var hop = Math.max(0, vy) * 1.6 + abs(sin(t * 7)) * 0.8; box(c, -12, -31 - hop, 11, 10, "#b5301f", 0.8); box(c, -7.2, -31 - hop, 1.6, 10, LIT); c.restore();
  }];

  S[19] = ["#f4e3c8", "#c9a06a", function (c, t, X) {
    var mx = sin(t * 0.9) * X * 0.55, my = -14 + sin(t * 1.8) * 8, x, y;
    for (x = -X + 5; x < X; x += 7.5) for (y = -44; y < 48; y += 7.5) {
      var dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx) * 2 + Math.PI / 2, s = clamp(40 / (d + 6), 0.5, 1.5); if (d < 17) continue;
      line(c, [x - cos(a) * 2.4 * s, y - sin(a) * 2.4 * s, x + cos(a) * 2.4 * s, y + sin(a) * 2.4 * s], 0.9 * s, "rgba(27,17,16,.7)");
    }
    c.lineCap = "butt"; c.strokeStyle = "#b5301f"; c.lineWidth = 7; c.beginPath(); c.arc(mx, my - 2, 8.5, Math.PI, TAU); c.lineTo(mx + 8.5, my + 7); c.moveTo(mx - 8.5, my - 2); c.lineTo(mx - 8.5, my + 7); c.stroke();
    box(c, mx - 12, my + 7, 7, 5); box(c, mx + 5, my + 7, 7, 5);
  }];

  S[20] = ["#d8c4ee", "#7d74b8", function (c, t, X) {
    var order = [3, 6, 1, 5, 0, 4, 2], steps = [], a = order.slice(), i, j, k, n = a.length, w = Math.min(10, 2 * X / (n + 1.5));
    for (i = 0; i < n; i++) for (j = 0; j < n - 1 - i; j++) if (a[j] > a[j + 1]) { steps.push(j); k = a[j]; a[j] = a[j + 1]; a[j + 1] = k; }
    var D = 0.42, P = steps.length * D + 2, p = mod(t, P), m = Math.min(steps.length, Math.floor(p / D)), q = m < steps.length ? ease(p / D - m) : 0;
    a = order.slice(); for (i = 0; i < m; i++) { j = steps[i]; k = a[j]; a[j] = a[j + 1]; a[j + 1] = k; }
    ground(c, X, 38);
    for (i = 0; i < n; i++) { var s = i, act = q && (i === steps[m] || i === steps[m] + 1); if (q && i === steps[m]) s += q; if (q && i === steps[m] + 1) s -= q; var h = 12 + a[i] * 9; box(c, (s - (n - 1) / 2) * (w + 1.6) - w / 2, 38 - h, w, h + 0.5, act ? "#8a2f6a" : INK, 1.2); }
  }];

  S[21] = ["#a9c4d8", "#5f7f9c", function (c, t, X) {
    var P = 10, p = mod(t, P) / P, rain = ease((p - 0.1) / 0.1) * (1 - ease((p - 0.5) / 0.1)), sun = ease((p - 0.55) / 0.15) * (1 - ease((p - 0.92) / 0.08)), i, q;
    c.fillStyle = "rgba(255,200,110," + 0.55 * sun + ")"; c.fillRect(-X, -60, 2 * X, 140);
    disc(c, X * 0.2, 10 - sun * 32, 11 * sun, "#ffe9a8");
    var cx = -sun * (X + 20) + sin(t * 0.6) * 3;
    for (i = 0; i < 26; i++) { q = mod(t * 1.5 + rnd(i), 1); var rx = (rnd(i + 30) * 2 - 1) * Math.min(X * 0.8, 30) + cx; line(c, [rx, -12 + q * 48, rx - 1.4, -6 + q * 48], 0.8, "rgba(20,30,50," + 0.8 * rain + ")"); }
    [[-13, -16, 9], [-2, -22, 12], [12, -17, 10], [0, -14, 10]].forEach(function (o) { disc(c, cx + o[0], o[1], o[2]); });
    if (rain > 0.9 && mod(t, 2.5) < 0.12) { c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(-X, -60, 2 * X, 140); }
    person(c, 4, 37, 0.95, 0); var open = rain; if (open > 0.02) { c.fillStyle = "#8a2f20"; c.beginPath(); c.arc(4, 12, 13 * open, Math.PI, TAU); c.fill(); line(c, [4, 12, 4, 25], 0.9); }
    ground(c, X, 37);
  }];

  S[22] = ["#ff9fb0", "#7a2f6e", function (c, t, X) {
    var b = t * 2, n = Math.floor(2 * X / 8), i, beat = Math.exp(-mod(b, 1) * 4);
    for (i = 0; i < n; i++) { var h = 6 + 24 * abs(sin(i * 1.7 + Math.floor(b) * 2.3)) * (0.35 + 0.65 * Math.exp(-mod(b + i * 0.03, 1) * 2.4)); box(c, -X + i * 8 + 4 - 2.6 + (2 * X - n * 8) / 2, 44 - h, 5.2, h + 10, INK, 1); }
    c.strokeStyle = LIT; c.lineWidth = 1 + beat * 1.6; c.beginPath(); c.arc(-X * 0.45, -16, 8 + beat * 2, 0, TAU); c.stroke(); line(c, [-X, -16, X, -16], 0.5, "rgba(255,243,210,.4)");
    for (i = 0; i < 6; i++) { var x = -X * 0.45 + (i + 1 - mod(b, 1)) * 18; if (x > -X * 0.45 - 1 && rnd(i + Math.floor(b)) > 0.3) disc(c, x, -16, 4.6); }
  }];

  S[23] = ["#f2a65a", "#8e3b46", function (c, t, X) {
    var i, n = 170, fx = sin(t * 0.7) * X * 0.45, fy = cos(t * 0.9) * 16 - 4;
    ground(c, X, 43); for (i = 0; i < 4; i++) line(c, [-X + (i + 0.5) * X / 2, 43, -X + (i + 0.5) * X / 2 + 2, 43 - 8 - rnd(i) * 8], 1);
    for (i = 0; i < n; i++) {
      var a = rnd(i) * TAU + t * (0.8 + rnd(i + 1) * 1.4), r = 5 + rnd(i + 2) * 22, lag = rnd(i + 5) * 0.8, gx = sin((t - lag) * 0.7) * X * 0.45, gy = cos((t - lag) * 0.9) * 16 - 4;
      var x = gx + cos(a) * r * 1.15, y = gy + sin(a * 1.3 + i) * r * 0.72, f = sin(t * 18 + i) * 1.1; line(c, [x - 1.5, y - f, x, y, x + 1.5, y - f], 0.75);
    }
    disc(c, fx, fy, 0);
  }];

  S[24] = ["#243a5e", "#4b5f8a", function (c, t, X) {
    var i, p;
    for (i = 0; i < 24; i++) disc(c, (rnd(i) * 2 - 1) * X, -48 + rnd(i + 20) * 50, 0.4 + 0.3 * sin(t * 2 + i), "#fff3d2");
    c.save(); c.translate(0, -34); c.rotate(sin(t) * 0.1); for (i = 0; i < 4; i++) { c.rotate(Math.PI / 4); poly(c, [-1, 0, 0, i % 2 ? -6 : -10, 1, 0, 0, i % 2 ? 6 : 10], LIT); } c.restore();
    c.fillStyle = "#e9eef5"; c.beginPath(); c.ellipse(0, 62, X * 1.5 + 20, 32, 0, 0, TAU); c.fill();
    pine(c, -25, 35, 1.1); pine(c, 27, 36, 1.3);
    for (i = 0; i < 5; i++) { p = mod(t * 0.25 + i / 5, 1); disc(c, 8 + sin(p * 5 + i) * 2 + p * 5, -2 - p * 24, 1.6 + p * 3.4, "rgba(233,238,245," + 0.35 * (1 - p) + ")"); }
    box(c, 6, 0, 5, 12); box(c, -14, 12, 28, 22); poly(c, [-18, 13, 18, 13, 0, -4]); poly(c, [-18, 12, -15, 13, 0, -1, 15, 13, 18, 12, 0, -5], "#e9eef5");
    var g = 0.85 + 0.15 * sin(t * 7) * sin(t * 3.1); c.globalAlpha = g; box(c, -10, 17, 7, 7, "#ffd27a"); box(c, 4, 17, 7, 7, "#ffd27a"); c.globalAlpha = 1; box(c, -2.6, 22, 5.2, 12, "#7a2c1c");
    for (i = 0; i < 26; i++) { p = mod(t * (0.1 + rnd(i) * 0.08) + rnd(i + 3), 1); disc(c, (rnd(i + 7) * 2 - 1) * X + sin(t + i) * 2, -52 + p * 104, 0.8, "rgba(255,255,255,.85)"); }
  }];

  /* Draws day n on a canvas, at the size it is shown at. In a window the theme's
     name covers the bottom edge, so `named` lifts the scene clear of it. */
  window.AdventScenes = {
    draw: function (canvas, n, t, named) {
      var s = S[n]; if (!s) return;
      var r = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
      var c = canvas.getContext("2d"), u = canvas.height / (named ? 116 : 100), X = canvas.width / u / 2;
      c.setTransform(u, 0, 0, u, canvas.width / 2, canvas.height * (named ? 0.44 : 0.5));
      var g = c.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, s[0]); g.addColorStop(1, s[1]);
      c.fillStyle = g; c.fillRect(-X, -60, 2 * X, 140);
      s[2](c, t, X);
    }
  };
})();
