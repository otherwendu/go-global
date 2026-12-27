/* Эффекты: звук и отклик нажатий, искры, штамп, глобус в шапке, табло направлений, оформление */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const LS = "oz-fx";
  const cfg = { snd: 1, look: "board" };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(LS) || "{}")); } catch (e) {}
  const keep = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} };
  const LOOKS = { paper: ["Паспорт", "#0b2236"], board: ["Табло", "#0c0e11"], hivis: ["Цех", "#15171a"] };
  function setLook(l, quiet) {
    if (!LOOKS[l]) l = "paper"; cfg.look = l; document.documentElement.dataset.look = l;
    const m = $('meta[name="theme-color"]'); if (m) m.content = LOOKS[l][1];
    document.querySelectorAll("[data-look-btn]").forEach(b => b.classList.toggle("on", b.dataset.lookBtn === l));
    if (!quiet) keep();
  }
  setLook(cfg.look, true);

  /* ---------- звук: всё синтезируется на месте, файлов нет ---------- */
  let ac = null, noiseBuf = null;
  function audio() {
    if (!cfg.snd) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = ac || new AC(); if (ac.state === "suspended") ac.resume();
      if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * .25, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      return ac;
    } catch (e) { return null; }
  }
  function burst(a, t, freq, q, dur, vol) {
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur + .02);
  }
  function tone(a, t, f0, f1, dur, vol, type) {
    const o = a.createOscillator(), g = a.createGain(); o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  const SND = {
    tap(a, t) { burst(a, t, 2400, 1.2, .028, .16); tone(a, t, 210, 120, .05, .12); },            /* клавиша */
    ok(a, t) { for (let i = 0; i < 4; i++) burst(a, t + i * .034, 2600 + i * 500, 6, .022, .22); tone(a, t + .13, 520, 780, .09, .08, "triangle"); }, /* трещотка */
    off(a, t) { burst(a, t, 900, 1, .04, .14); tone(a, t, 160, 90, .08, .12); },
    stamp(a, t) { tone(a, t, 120, 45, .22, .5); burst(a, t, 500, .7, .12, .35); burst(a, t + .02, 3000, 2, .03, .12); },
    flip(a, t) { burst(a, t, 3800, 3, .014, .05); }
  };
  function play(k) { const a = audio(); if (!a) return; try { SND[k](a, a.currentTime + .001); } catch (e) {} }

  /* ---------- слой для колец и искр ---------- */
  const cv = document.createElement("canvas"); cv.className = "fx-layer"; document.body.appendChild(cv);
  const cx = cv.getContext("2d"); let W = 0, H = 0, DPR = 1, parts = [], rings = [], raf = 0;
  function fit() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  fit(); addEventListener("resize", fit);
  const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--fx").trim() || "#f59e0b";
  function loop() {
    raf = 0; cx.clearRect(0, 0, W, H);
    rings = rings.filter(r => (r.t += 1 / 60) < r.d);
    rings.forEach(r => { const k = r.t / r.d, e = 1 - Math.pow(1 - k, 3); cx.globalAlpha = (1 - k) * .55; cx.strokeStyle = r.c; cx.lineWidth = 2.5 * (1 - k) + .5; cx.beginPath(); cx.arc(r.x, r.y, 6 + e * r.R, 0, 6.283); cx.stroke(); });
    parts = parts.filter(p => (p.l -= 1 / 60) > 0 && p.y < H + 20);
    cx.lineCap = "round";
    parts.forEach(p => {
      const px = p.x, py = p.y; p.vy += p.g; p.vx *= .985; p.x += p.vx; p.y += p.vy;
      const k = Math.min(1, p.l / p.L); cx.globalAlpha = k; cx.strokeStyle = p.c; cx.lineWidth = p.w * (0.4 + k * .6);
      cx.beginPath(); cx.moveTo(px, py); cx.lineTo(p.x, p.y); cx.stroke();
    });
    cx.globalAlpha = 1;
    if (rings.length || parts.length) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  function ring(x, y, R) { rings.push({ x, y, R: R || 34, t: 0, d: .45, c: accent() }); kick(); }
  /* искры как от болгарки: веер вверх и в сторону, падают по дуге */
  function sparks(x, y, n, spread) {
    const cols = ["#fff7d6", "#ffd166", "#ffb020", "#ff7a1a"];
    for (let i = 0; i < (n || 26); i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * (spread || 2.4), v = 3 + Math.random() * 7, L = .45 + Math.random() * .5;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .32, l: L, L, w: 1 + Math.random() * 1.6, c: cols[i % cols.length] });
    }
    kick();
  }
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  /* ---------- отклик на нажатие ---------- */
  const PRESS = "button,.pill,.task,.step,.ghost,.cd-chg,.cd-track,.cd-dest,.month>header,.q>header,.wd,a.btnlike,.cc-h,.pf-add,[data-press]";
  let down = null;
  addEventListener("pointerdown", e => {
    const el = e.target.closest && e.target.closest(PRESS); if (!el || el.disabled) return;
    down = el; el.classList.add("prs"); ring(e.clientX, e.clientY, el.matches(".task,.step") ? 26 : 38);
    if (!el.matches(".task,.step")) play("tap");
  }, { passive: true });
  const up = () => { if (down) { const d = down; down = null; setTimeout(() => d.classList.remove("prs"), 90); } };
  addEventListener("pointerup", up, { passive: true }); addEventListener("pointercancel", up, { passive: true });
  addEventListener("scroll", up, { passive: true });

  /* ---------- штамп на закрытый месяц ---------- */
  function stamp(el, text) {
    if (!el) return; const s = document.createElement("div"); s.className = "stamp"; s.innerHTML = `<b>${text || "CLEARED"}</b><span>${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()}</span>`;
    el.appendChild(s); play("stamp"); if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
    const [x, y] = mid(el); setTimeout(() => sparks(x, y, 40, 6.283), 140); setTimeout(() => s.classList.add("out"), 2400); setTimeout(() => s.remove(), 3100);
  }

  /* ---------- табло направлений в посадочном ---------- */
  const DEST = [["YYC", "Калгари"], ["PER", "Перт"], ["AKL", "Окленд"], ["YEG", "Эдмонтон"], ["BNE", "Брисбен"], ["???", "где больше платят"]];
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ?";
  function flap() {
    const code = $("#destCode"), city = $("#destCity"); if (!code) return;
    let k = 0, busy = false;
    code.innerHTML = DEST[0][0].split("").map(c => `<i>${c}</i>`).join("");
    const cells = [...code.children];
    function go() {
      if (busy || document.hidden) return; busy = true; k = (k + 1) % DEST.length; const to = DEST[k][0]; let left = cells.length;
      city.classList.add("sw");
      setTimeout(() => { city.textContent = DEST[k][1]; city.classList.remove("sw"); }, 260);
      cells.forEach((c, i) => {
        let n = 5 + i * 3 + Math.floor(Math.random() * 3);
        const iv = setInterval(() => {
          c.textContent = --n > 0 ? ABC[Math.floor(Math.random() * 26)] : to[i]; c.classList.remove("fl"); void c.offsetWidth; c.classList.add("fl");
          if (n <= 0) { clearInterval(iv); if (!--left) busy = false; }
        }, 55);
      });
    }
    setInterval(go, 3400);
    ["#cdTrack", "#cdDest"].forEach(q => { const el = $(q); if (el) el.addEventListener("click", () => { play("flip"); go(); }); });
  }

  /* ---------- глобус ---------- */
  /* Контуры материков нарисованы грубо, по опорным точкам: на точечном глобусе этого хватает. */
  const LAND = [
    [-168,66,-156,71,-140,70,-125,70,-110,68,-95,72,-82,73,-78,62,-65,60,-56,52,-66,45,-70,42,-75,36,-81,31,-80,25,-83,29,-90,29,-97,26,-97,20,-91,18,-87,21,-87,15,-83,10,-79,8,-85,11,-94,16,-105,20,-110,24,-114,31,-118,34,-124,40,-124,48,-131,55,-141,60,-152,59,-160,55,-166,60],
    [-52,82,-22,82,-20,74,-24,69,-40,65,-44,60,-51,64,-54,70,-60,76,-70,78],
    [-78,8,-72,12,-62,10,-52,5,-50,0,-37,-5,-35,-9,-39,-17,-41,-22,-48,-27,-53,-34,-58,-38,-63,-41,-66,-46,-69,-52,-72,-53,-75,-47,-73,-38,-71,-30,-70,-18,-76,-14,-81,-5,-80,0],
    [-17,21,-16,28,-10,31,-6,36,3,37,10,37,11,33,20,32,25,32,32,31,34,28,37,22,39,15,43,11,51,12,49,5,42,-2,39,-8,40,-15,35,-21,35,-25,32,-29,27,-34,20,-35,18,-32,15,-25,12,-17,13,-9,9,-1,9,4,5,6,-4,5,-8,4,-13,8,-17,14],
    [44,-25,47,-25,50,-15,49,-12,44,-17],
    [-9,37,-9,43,-1,44,-4,48,2,51,8,54,8,57,11,56,12,54,19,54,21,57,24,59,30,60,22,60,21,64,25,66,18,63,11,58,6,58,5,62,13,68,25,71,40,67,45,68,60,69,68,72,80,73,100,76,113,74,130,71,150,70,170,69,180,67,180,65,172,61,163,58,160,52,156,51,155,57,143,59,135,54,141,48,132,43,128,38,126,34,122,37,118,38,121,31,119,25,110,21,106,18,109,12,105,9,100,13,99,8,103,2,101,6,98,10,97,17,92,21,88,22,80,15,77,8,73,16,72,21,67,25,57,25,52,27,49,30,51,24,56,25,59,22,52,16,43,13,39,21,35,28,36,36,28,37,26,40,23,38,20,40,15,45,12,44,18,40,16,38,12,42,9,44,3,43,0,39,-5,36],
    [-5,50,1,51,0,54,-2,58,-6,58,-5,54], [-10,52,-6,52,-6,55,-10,54], [-24,65,-14,66,-14,64,-22,63],
    [130,31,136,34,141,36,142,42,145,44,141,45,139,38,133,35],
    [95,5,104,-5,106,-6,100,0], [109,1,117,7,119,1,116,-4,110,-3], [105,-7,114,-8,114,-7,106,-6], [120,18,122,18,126,8,122,7,120,13],
    [131,-1,141,-3,147,-6,150,-10,142,-9,138,-8,133,-4],
    [114,-22,114,-34,118,-35,124,-33,131,-31,136,-35,140,-38,147,-38,150,-37,153,-28,149,-21,146,-19,142,-11,141,-17,136,-12,130,-12,126,-14,122,-18],
    [145,-41,148,-41,147,-43,146,-43], [173,-35,176,-37,178,-38,175,-41,174,-39], [172,-41,174,-42,171,-44,167,-46,168,-44]
  ];
  const HOME = [37.55, 51.28], CITIES = [[-114.07, 51.05, "Калгари"], [115.86, -31.95, "Перт"], [174.76, -36.85, "Окленд"]];
  function inPoly(p, x, y) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  const v3 = (lon, lat) => { const a = lon * Math.PI / 180, b = lat * Math.PI / 180, c = Math.cos(b); return [c * Math.sin(a), Math.sin(b), c * Math.cos(a)]; };
  function globe() {
    const g = $("#globe"); if (!g) return; const c = g.getContext("2d");
    const dots = [];
    for (let lat = -57; lat <= 81; lat += 3) { const step = 3 / Math.max(.25, Math.cos(lat * Math.PI / 180)); for (let lon = -180; lon < 180; lon += step) if (LAND.some(p => inPoly(p, lon, lat))) dots.push(v3(lon, lat)); }
    const home = v3(HOME[0], HOME[1]);
    const arcs = CITIES.map(ct => { const to = v3(ct[0], ct[1]), pts = [], dot = home[0] * to[0] + home[1] * to[1] + home[2] * to[2], om = Math.acos(dot), so = Math.sin(om);
      for (let i = 0; i <= 48; i++) { const t = i / 48, a = Math.sin((1 - t) * om) / so, b = Math.sin(t * om) / so, lift = 1 + .22 * Math.sin(Math.PI * t); pts.push([(a * home[0] + b * to[0]) * lift, (a * home[1] + b * to[1]) * lift, (a * home[2] + b * to[2]) * lift]); }
      return { to, pts, name: ct[2] }; });
    let w = 0, h = 0, R = 0, ox = 0, oy = 0, rot = -.75, vel = .0022, tilt = .2, drag = null, on = true, t0 = performance.now(), css = {};
    function size() { const r = g.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; g.width = w * d; g.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); R = Math.min(w * .40, h * .21, 260); ox = w * .5; oy = Math.max(R + 78, h * .27);
      const cs = getComputedStyle(document.documentElement); css = { dot: cs.getPropertyValue("--globe-dot").trim() || "#9fd3ee", arc: cs.getPropertyValue("--fx").trim() || "#ffd166", rim: cs.getPropertyValue("--globe-rim").trim() || "rgba(120,190,230,.5)" }; }
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    function pr(p) { const cr = Math.cos(rot), sr = Math.sin(rot), x = p[0] * cr + p[2] * sr, z0 = -p[0] * sr + p[2] * cr, y = p[1] * ct - z0 * st, z = p[1] * st + z0 * ct; return [ox + x * R, oy - y * R, z]; }
    function frame(now) {
      if (!on) return; requestAnimationFrame(frame);
      if (!drag) rot += vel; const T = (now - t0) / 1000;
      c.clearRect(0, 0, w, h);
      const gr = c.createRadialGradient(ox - R * .3, oy - R * .35, R * .1, ox, oy, R * 1.25); gr.addColorStop(0, "rgba(120,190,235,.20)"); gr.addColorStop(.75, "rgba(60,120,170,.07)"); gr.addColorStop(1, "rgba(60,120,170,0)");
      c.fillStyle = gr; c.beginPath(); c.arc(ox, oy, R * 1.25, 0, 6.283); c.fill();
      c.strokeStyle = css.rim; c.lineWidth = 1; c.globalAlpha = .7; c.beginPath(); c.arc(ox, oy, R, 0, 6.283); c.stroke(); c.globalAlpha = 1;
      c.fillStyle = css.dot;
      for (let i = 0; i < dots.length; i++) { const p = pr(dots[i]); if (p[2] <= 0) continue; c.globalAlpha = .3 + p[2] * .7; const s = 1.2 + p[2] * 1.3; c.fillRect(p[0] - s / 2, p[1] - s / 2, s, s); }
      c.lineWidth = 1.6; c.lineCap = "round";
      arcs.forEach((a, k) => {
        const ph = (T * .22 + k * .33) % 1; c.strokeStyle = css.arc; let prev = null;
        for (let i = 0; i < a.pts.length; i++) { const p = pr(a.pts[i]), vis = p[2] > -.12; if (prev && vis && prev.v) { const d = Math.abs(i / 48 - ph), near = Math.max(0, 1 - Math.min(d, 1 - d) * 7); c.globalAlpha = .28 + near * .72; c.beginPath(); c.moveTo(prev.x, prev.y); c.lineTo(p[0], p[1]); c.stroke(); } prev = { x: p[0], y: p[1], v: vis }; }
        const pl = pr(a.pts[Math.round(ph * 48)]); if (pl[2] > -.12) { c.globalAlpha = 1; c.fillStyle = "#fff"; c.beginPath(); c.arc(pl[0], pl[1], 2.6, 0, 6.283); c.fill(); }
        const e = pr(a.to); if (e[2] > 0) { const pu = (T * .9 + k * .3) % 1; c.fillStyle = css.arc; c.globalAlpha = 1; c.beginPath(); c.arc(e[0], e[1], 3.2, 0, 6.283); c.fill(); c.globalAlpha = (1 - pu) * .7; c.beginPath(); c.arc(e[0], e[1], 3 + pu * 12, 0, 6.283); c.stroke();
          c.globalAlpha = Math.min(1, e[2] * 2); c.fillStyle = "rgba(255,255,255,.92)"; c.font = "600 11px -apple-system,system-ui,sans-serif"; c.fillText(a.name, e[0] + 8, e[1] + 4); }
        c.fillStyle = css.dot;
      });
      const hp = pr(home); if (hp[2] > 0) { c.globalAlpha = 1; c.fillStyle = "#fff"; c.beginPath(); c.arc(hp[0], hp[1], 3.6, 0, 6.283); c.fill(); c.font = "700 11px -apple-system,system-ui,sans-serif"; c.fillText("Губкин", hp[0] + 8, hp[1] - 6); }
      c.globalAlpha = 1;
    }
    size(); addEventListener("resize", size); document.addEventListener("lookchange", size);
    g.addEventListener("pointerdown", e => { drag = { x: e.clientX, r: rot, t: performance.now(), lx: e.clientX }; try { g.setPointerCapture(e.pointerId); } catch (x) {} });
    g.addEventListener("pointermove", e => { if (!drag) return; rot = drag.r + (e.clientX - drag.x) / R; vel = (e.clientX - drag.lx) / R * .5 || vel; drag.lx = e.clientX; });
    const end = () => { if (!drag) return; drag = null; vel = Math.max(-.03, Math.min(.03, vel)); const ease = setInterval(() => { vel += (.0022 * Math.sign(vel || 1) - vel) * .06; if (Math.abs(Math.abs(vel) - .0022) < .0002) clearInterval(ease); }, 50); };
    g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(frame); } else if (!v) on = false; }).observe(g);
    document.addEventListener("visibilitychange", () => { if (document.hidden) on = false; else if (!on) { on = true; requestAnimationFrame(frame); } });
    requestAnimationFrame(frame);
  }

  /* ---------- оформление и звук: переключатели ---------- */
  document.addEventListener("click", e => {
    const lb = e.target.closest("[data-look-btn]"); if (lb) { setLook(lb.dataset.lookBtn); document.dispatchEvent(new Event("lookchange")); return; }
    const sb = e.target.closest("#sndBtn"); if (sb) { cfg.snd = cfg.snd ? 0 : 1; keep(); sndUi(); if (cfg.snd) play("ok"); }
  });
  function sndUi() { const b = $("#sndBtn"); if (b) { b.textContent = cfg.snd ? "🔊 Звук нажатий: вкл" : "🔇 Звук нажатий: выкл"; b.classList.toggle("on", !!cfg.snd); } }

  window.FX = { play, ring, sparks, stamp, mid, setLook, cfg };
  const boot = () => { setLook(cfg.look, true); sndUi(); flap(); globe(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
