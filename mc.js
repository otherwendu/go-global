/* Mission Control (v16): шапка с глобусом, следующая задача, готовность, график этапов, страны, нижнее меню.
   Все цифры считаются из плана и отметок пользователя, выдуманных значений нет. */
(() => {
  const G = window.GG; if (!G) return;
  const { S, P, esc } = G, $ = s => document.querySelector(s), root = document.documentElement, D = Math.PI / 180, HOME = [37.55, 51.28];
  const C = [
    { k: "ca", n: "Канада", lat: 51.1, lon: -114, img: "ph-ca.jpg", cap: "Озеро Морейн, Альберта. Фото: Gorgo, общественное достояние", pos: "50% 45%", visa: [5, 0, "LMIA около 5 месяцев, потом ещё сама виза", 1] },
    { k: "au", n: "Австралия", lat: -31.9, lon: 116, img: "ph-au.jpg", cap: "Сидней на закате. Фото: Benh LIEU SONG, CC BY-SA 4.0", pos: "40% 60%", visa: [3, 9, "половина заявок за 3 месяца, остальные до 9"] },
    { k: "nz", n: "Новая Зеландия", lat: -36.8, lon: 174.7, img: "ph-nz.jpg", cap: "Озеро Хукер и гора Аораки. Фото: Andy Kerr, CC0", pos: "50% 50%", visa: [1.3, 0, "80% заявок за 5,5 недели"] }];
  if (!C.some(c => c.k === S.dest)) S.dest = "ca";
  if (!Array.isArray(S.log)) S.log = [];
  let sel = C.findIndex(c => c.k === S.dest), open = 0, prev = null, first = true;
  const main = () => C.findIndex(c => c.k === S.dest);
  const wd = c => ((P.world && P.world.main) || []).find(x => x.name.indexOf(c.n) >= 0) || {};
  const unit = (lo, la) => [Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D), Math.cos(la * D) * Math.cos(lo * D)];
  const km = c => { const a = unit(...HOME), b = unit(c.lon, c.lat); return Math.round(Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * 6371 / 100) * 100; };
  const kms = c => km(c).toLocaleString("ru-RU") + " км";
  const pad = n => String(n).padStart(2, "0"), MS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const ml = id => { const [y, m] = id.split("-"); return /^\d\d$/.test(m || "") ? MS[m - 1] + " " + y : y; };
  const short = t => esc(String(t).replace(/ \(раздел[^)]*\)/, "").split(/\. (?=[А-ЯA-Z])/)[0]);
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };

  /* ---------- глобус ---------- */
  const globes = [];
  const aim = c => { const a = unit(...HOME), b = unit(c.lon, c.lat), m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], n = Math.hypot(...m); return [Math.atan2(m[0], m[2]) / D, Math.asin(m[1] / n) / D]; };
  function globe(cv) { if (!cv || cv._g) return; const st = cv._g = { lo: 20, la: 30, t: aim(C[sel]), drag: null, cv };
    cv.addEventListener("pointerdown", e => { st.drag = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener("pointermove", e => { if (!st.drag) return; st.lo -= (e.clientX - st.drag[0]) * .45; if (e.pointerType === "mouse") st.la = Math.max(-75, Math.min(75, st.la + (e.clientY - st.drag[1]) * .45)); st.drag = [e.clientX, e.clientY]; st.t = null; });
    ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => st.drag = null)); globes.push(st); }
  function paint(st, now) { const cv = st.cv, dpr = Math.min(2, devicePixelRatio || 1), Wd = cv.clientWidth, H = cv.clientHeight; if (!Wd || !H) return;
    if (cv.width !== Math.round(Wd * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(Wd * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext("2d"), cs = getComputedStyle(cv), col = n => cs.getPropertyValue(n).trim();
    if (st.t) { const d = ((st.t[0] - st.lo + 540) % 360) - 180; st.lo += d * .07; st.la += (st.t[1] - st.la) * .07; }
    const R = Math.min(Wd, H) / 2 - 6, cx = Wd / 2, cy = H / 2, sl = Math.sin(st.la * D), cl = Math.cos(st.la * D), c0 = Math.cos(-st.lo * D), s0 = Math.sin(-st.lo * D);
    const pr = p => { const x1 = p[0] * c0 + p[2] * s0, z1 = -p[0] * s0 + p[2] * c0; return [x1, p[1] * cl - z1 * sl, p[1] * sl + z1 * cl]; };
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, Wd, H);
    let g = x.createRadialGradient(cx - R * .4, cy - R * .45, R * .05, cx, cy, R); g.addColorStop(0, col("--g1")); g.addColorStop(1, col("--g2")); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip(); x.fillStyle = col("--gl");
    (window.LAND || []).forEach(f => { let any = 0; x.beginPath(); for (let i = 0; i < f.length; i += 2) { let p = pr(unit(f[i], f[i + 1])); if (p[2] > 0) any = 1; else { const n = Math.hypot(p[0], p[1]) || 1; p = [p[0] / n * 1.02, p[1] / n * 1.02]; } x[i ? "lineTo" : "moveTo"](cx + p[0] * R, cy - p[1] * R); } if (any) { x.closePath(); x.fill(); } });
    g = x.createRadialGradient(cx - R * .3, cy - R * .35, R * .5, cx, cy, R); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.38)"); x.fillStyle = g; x.fillRect(0, 0, Wd, H); x.restore();
    const a = unit(...HOME), ac = col("--ac"), ink = col("--ink"), lab = (t, px, py, right, c, w) => { x.font = `${w} 13px Rubik, system-ui, sans-serif`; x.textAlign = right ? "right" : "left"; x.lineWidth = 3; x.strokeStyle = col("--g2"); x.strokeText(t, px, py); x.fillStyle = c; x.fillText(t, px, py); };
    C.forEach((c, i) => { const b = unit(c.lon, c.lat), om = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]), on = i === sel, pts = [];
      for (let k = 0; k <= 60; k++) { const t = k / 60, w1 = Math.sin((1 - t) * om) / Math.sin(om), w2 = Math.sin(t * om) / Math.sin(om), h = 1 + .16 * Math.sin(Math.PI * t); pts.push(pr([(a[0] * w1 + b[0] * w2) * h, (a[1] * w1 + b[1] * w2) * h, (a[2] * w1 + b[2] * w2) * h])); }
      const vis = p => p[2] > 0 || Math.hypot(p[0], p[1]) > 1; x.beginPath(); let pen = 0; pts.forEach(p => { if (vis(p)) { x[pen ? "lineTo" : "moveTo"](cx + p[0] * R, cy - p[1] * R); pen = 1; } else pen = 0; });
      x.strokeStyle = on ? ac : ink; x.globalAlpha = on ? 1 : .35; x.lineWidth = on ? 2.4 : 1.2; x.setLineDash(on ? [] : [3, 5]); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
      if (on && now) { const p = pts[Math.round(((now / 3200) % 1) * 60)]; if (vis(p)) { x.fillStyle = "#fff"; x.beginPath(); x.arc(cx + p[0] * R, cy - p[1] * R, 3.5, 0, 7); x.fill(); } }
      const e = pr(b); if (e[2] > 0) { x.fillStyle = on ? ac : ink; x.beginPath(); x.arc(cx + e[0] * R, cy - e[1] * R, on ? 5.5 : 3.5, 0, 7); x.fill(); lab(c.n, cx + e[0] * R + (e[0] > .3 ? -10 : 10), cy - e[1] * R - 8, e[0] > .3, on ? ac : ink, on ? 600 : 500); } });
    const h = pr(a); if (h[2] > 0) { x.fillStyle = "#fff"; x.beginPath(); x.arc(cx + h[0] * R, cy - h[1] * R, 4, 0, 7); x.fill(); lab("Губкин", cx + h[0] * R + 9, cy - h[1] * R + 14, false, ink, 500); } }
  (function loop(t) { if (!document.hidden) globes.forEach(g => paint(g, t || 1)); requestAnimationFrame(loop); })(0);
  const pick = i => { sel = i; globes.forEach(g => g.t = aim(C[sel])); dest(); world(); };

  /* ---------- расчёт из плана ---------- */
  const dirOf = (c, t) => /ВКР/.test(t) ? "cert" : c === "eng" ? "eng" : c === "money" ? "fin" : c === "cert" ? "cert" : /ортфолио|Фото и видео|Видео-визитка/.test(t) ? "pf"
    : /Справка (об опыте|из)|СФР|бывшего мастера|рекомендател|Выйти в ФН/.test(t) ? "exp" : c === "docs" ? (/виз|Виз|иометри|едосмотр|LMIA|консультан|ECA|Express|АИОР|Военкомат/.test(t) ? "imm" : "docs") : c === "job" ? "job" : "life";
  const PH = [["Foundation", "Понять, где ты сейчас, и выбрать страну", "с самого начала"], ["Preparation", "Английский, IELTS, документы, сертификаты", "можно вести вместе с этапом 1"], ["Professional profile", "Резюме, LinkedIn, портфолио, справки об опыте", "сильнее после первых справок этапа 2"],
    ["Job search", "Работодатели, отклики, собеседования, спонсорство", "нужны резюме и результат IELTS"], ["Relocation", "Виза, деньги, билеты, жильё", "нужен оффер. Копить можно уже сейчас"], ["Arrival", "Первые недели: документы, банк, SIM, жильё", "после вылета"]];
  const ST = { done: "закрыт", now: "идёт сейчас", part: "начат заранее", wait: "впереди", none: "нет задач" };
  function calc() { const PM = G.PM || [], tgt = (S.target || P.defaultTarget).slice(0, 7), T = [];
    PM.forEach((m, mi) => m.items.forEach(it => T.push({ id: it.id, c: it.c, t: it.t, m: m.id, mi, mt: m.title, d: dirOf(it.c, it.t), on: !!S.tasks[it.id] })));
    const before = T.filter(x => x.m <= tgt);
    const dims = [["Английский", ["eng"]], ["Карьера", ["exp", "cert", "pf", "job"]], ["Документы и виза", ["docs", "imm"]], ["Деньги", ["fin"]]].map(([n, ks]) => { const a = before.filter(x => ks.includes(x.d)), d = a.filter(x => x.on).length; return { n, a, d, p: a.length ? Math.round(d / a.length * 100) : null, next: a.find(x => !x.on), st: !a.length ? "нет задач в плане" : !d ? "не начато" : d === a.length ? "готово" : "в работе" }; });
    const have = dims.filter(d => d.p !== null), all = have.length ? Math.round(have.reduce((s, d) => s + d.p, 0) / have.length) : null;
    const phOf = x => x.m > "2027-12" ? (x.m < "2028-b" ? 6 : 0) : x.m > tgt ? 0 : x.m === "2026-12" && x.c !== "eng" ? 1 : /АИОР|PTE и IELTS|Разобрать по 10|план обучений/.test(x.t) ? 1 : ["eng", "docs", "cert"].includes(x.d) ? 2 : ["exp", "pf"].includes(x.d) || /езюме|LinkedIn на|Фото для профиля/.test(x.t) ? 3 : x.d === "job" ? 4 : 5;
    const phases = PH.map(([name, about, dep], i) => { const list = T.filter(x => phOf(x) === i + 1), d = list.filter(x => x.on).length, mi = list.map(x => x.mi), ids = list.map(x => x.m).sort(); return { id: i + 1, name, about, dep, list, d, n: list.length, p: list.length ? Math.round(d / list.length * 100) : 0, a: Math.min(...mi), b: Math.max(...mi), from: ids[0] ? ml(ids[0]) : "", to: ids[0] ? ml(ids[ids.length - 1]) : "" }; });
    const cur = phases.find(p => p.n && p.d < p.n) || phases[5]; phases.forEach(p => p.s = !p.n ? "none" : p.d === p.n ? "done" : p === cur ? "now" : p.d ? "part" : "wait");
    const cm = G.currentMonthId(), cmo = PM.find(m => m.id === cm), todo = cmo ? [...(cmo.carry || []), ...cmo.items.filter(it => !S.tasks[it.id])] : [];
    const cols = PM.filter(m => m.id <= "2028-a").map(m => m.id), now = new Date(), tp = Math.max(0, cols.indexOf(cm)) + (now.getDate() - 1) / 31;
    return { T, dims, all, phases, cur, cmo, mission: todo[0], cols, tp, ielts: T.find(x => /IELTS General, попытка/.test(x.t) && !x.on) }; }

  /* журнал: записываем, что реально отмечено на этом устройстве, начиная с v16 */
  function journal(T) { const done = new Set(T.filter(x => x.on).map(x => x.id)); if (prev) { let ch = 0; T.forEach(x => { if (x.on && !prev.has(x.id)) { S.log.unshift({ d: today(), k: "Закрыл задачу", t: x.t }); ch = 1; } }); if (ch) { S.log = S.log.slice(0, 40); G.save(); } } prev = done; }
  const tk = a => `<span class="m-tk" aria-hidden="true">${a.slice().sort((x, y) => y.on - x.on).map((x, i) => `<i${x.on ? ' class="on"' : ""} style="--i:${i}"></i>`).join("")}</span>`;
  const TAB = { eng: "eng", job: "jobs", money: "money", docs: "docs", cert: "me" };

  function dest() { const m = main(); $("#mcDest").innerHTML = C.map((c, i) => `<button data-mc="pick" data-i="${i}" class="${i === sel ? "on" : ""}"><img src="${c.img}" alt="" loading="lazy" style="object-position:${c.pos}"><b>${c.n}</b><small>${kms(c)}${i === m ? ", основное" : ""}</small></button>`).join(""); $("#mcDir").textContent = C[m].n;
    let box = $("#mcCountry"); if (!box) { box = document.createElement("section"); box.id = "mcCountry"; box.className = "m-country"; $(".m-h").after(box); }
    const c = C[sel], w = wd(c);
    box.innerHTML = `<header><div><h2>${c.n}: что делать</h2><p>${sel === m ? "Основное направление" : "Запасное направление"}${w.route ? ". " + esc(w.route) : ""}</p></div>${w.pay ? `<b>${esc(w.pay)}</b>` : ""}</header>` +
      (w.facts ? `<dl>${w.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>` : "") +
      (w.steps ? `<ol>${w.steps.map(t => `<li>${t}</li>`).join("")}</ol>` : `<p class="m-note">Шагов для этой страны в плане нет.</p>`) +
      (w.warn ? `<p class="m-warn">${w.warn}</p>` : "") +
      `<p class="m-note">План по месяцам ниже общий для всех трёх стран.</p><div class="m-btns">${sel === m ? "" : `<button class="m-pri" data-mc="main">Сделать основным</button>`}<button class="m-sec" data-mc="tab" data-t="world">Открыть раздел «Страны»</button></div>`; }
  function render() { const R = calc(), { dims, phases, cur, mission: ms } = R; journal(R.T);
    $("#mcPh").innerHTML = `${cur.id} из 6<small>${cur.name}</small>`;
    $("#mcAll").innerHTML = R.all === null ? `—<small>в плане нет задач</small>` : `${R.all}%<small>среднее по четырём направлениям</small>`;
    if (!open) open = cur.id; const p = phases[open - 1], todo = p.list.filter(x => !x.on), dn = p.list.filter(x => x.on), N = R.cols.length || 1, e = $("#mcDash");
    e.className = "mc" + (first ? " anim" : ""); first = false;
    e.innerHTML = `<div class="m-dash"><section class="m-mission"><h2>Your next mission</h2>${ms ? `<p class="m-mt">${esc(ms.t)}</p><dl><div><dt>Направление</dt><dd>${esc((P.cats[ms.c] || P.cats.life).name)}</dd></div><div><dt>Срок</dt><dd>${esc(R.cmo.title)}${ms.from ? ", хвост из " + esc(ms.from) : ""}</dd></div></dl><div class="m-btns"><button class="m-pri" data-mc="done" data-id="${esc(ms.id)}">Отметить сделанным</button><button class="m-sec" data-mc="go" data-c="${esc(ms.c)}">Открыть раздел</button></div>` : `<p class="m-mt">В этом месяце всё закрыто</p><p class="m-note">Можно взять задачу из следующего месяца ниже.</p>`}</section>
      <section class="m-ready"><h2>Readiness</h2><p class="m-note">Один кубик — одна задача из плана до вылета. Цветной — сделана.</p><ul>${dims.map(d => `<li><div class="m-r1"><h3>${d.n}</h3><span>${d.p === null ? "—" : d.p + "%"}</span></div>${tk(d.a)}<p class="m-r2">${d.st}${d.a.length ? `, ${d.d} из ${d.a.length}` : ""}</p>${d.next ? `<p class="m-r3"><b>Дальше:</b> ${short(d.next.t)}</p>` : ""}</li>`).join("")}</ul></section>
      ${R.ielts ? `<section class="m-hold"><h2>Что сейчас держит</h2><p><b>IELTS ещё не сдан.</b> Пока его нет, стоят поиск работы и виза.</p></section>` : ""}
      <section class="m-journal"><h2>Journal</h2>${S.log.length ? `<ul>${S.log.slice(0, 5).map(l => `<li><time>${l.d === today() ? "сегодня" : +l.d.slice(8) + " " + MS[+l.d.slice(5, 7) - 1]}</time><p><b>${esc(l.k)}</b> ${short(l.t)}</p></li>`).join("")}</ul>` : `<p class="m-note">Пока пусто. Отметь первую задачу, и она появится здесь.</p>`}</section></div>
      <div class="sec-head"><h2>Expedition timeline</h2><p>Шесть этапов до первых недель в новой стране. Этапы идут внахлёст. Нажми на этап, чтобы открыть его задачи.</p></div>
      <figure class="m-gantt"><figcaption>Когда идёт каждый этап и сколько в нём сделано</figcaption><div class="m-ax"><span></span><div style="--n:${N}">${R.cols.map(id => `<i>${/^\d{4}-\d\d$/.test(id) ? MS[id.slice(5) - 1][0].toUpperCase() : "’" + id.slice(2, 4)}</i>`).join("")}<b style="left:${Math.min(100, R.tp / N * 100)}%"><u>сегодня</u></b></div></div>
      ${phases.map(x => `<button class="m-gr ${x.s}${x.id === open ? " sel" : ""}" data-mc="open" data-i="${x.id}" aria-pressed="${x.id === open}"><span class="m-gn"><b>${pad(x.id)}</b><em>${x.name}</em></span><span class="m-gt">${x.n ? `<span class="m-gb" style="left:${x.a / N * 100}%;width:${(Math.min(x.b, N - 1) - x.a + 1) / N * 100}%"><i style="width:${x.p}%"></i></span>` : ""}</span><span class="m-gp">${x.n ? x.p + "%" : "—"}</span></button>`).join("")}
      <p class="m-leg"><span><i class="l1"></i>сделано</span><span><i class="l2"></i>осталось</span></p></figure>
      <article class="m-phase"><header><span class="m-big">${pad(p.id)}</span><div><h3>${p.name}</h3><p>${p.about}</p></div></header>
      <dl class="m-facts m-f4"><div><dt>Статус</dt><dd>${ST[p.s]}</dd></div><div><dt>Сроки</dt><dd>${p.n ? (p.from === p.to ? p.from : p.from + " — " + p.to) : "—"}</dd></div><div><dt>Сделано</dt><dd>${p.d} из ${p.n}</dd></div><div><dt>Зависит от</dt><dd>${p.dep}</dd></div></dl>
      ${tk(p.list)}<div class="m-cols"><div><h4>Дальше по этапу</h4><ul class="m-tl">${todo.slice(0, 5).map(t => `<li><button data-mc="done" data-id="${esc(t.id)}" aria-label="Отметить сделанным"></button><span>${short(t.t)}<small>${esc(t.mt)}</small></span></li>`).join("") || `<li class="m-em">${p.n ? "Всё закрыто" : "В плане нет задач этого этапа"}</li>`}</ul>${todo.length > 5 ? `<p class="m-note">И ещё ${todo.length - 5}. Все задачи есть ниже, в списке по месяцам.</p>` : ""}</div>
      <div><h4>Уже сделано</h4><ul class="m-tl m-dn">${dn.slice(0, 5).map(t => `<li><i></i><span>${short(t.t)}</span></li>`).join("") || `<li class="m-em">Пока ничего</li>`}</ul>${dn.length > 5 ? `<p class="m-note">И ещё ${dn.length - 5}.</p>` : ""}</div></div></article>`; }

  function world() { const c = C[sel], w = wd(c), m = main(), e = $("#mcWorld"); if (!e) return;
    e.innerHTML = `<section class="m-whero"><img src="${c.img}" alt="${esc(c.cap)}" style="object-position:${c.pos}"><div><div class="m-chips" role="group" aria-label="Страна">${C.map((x, i) => `<button data-mc="pick" data-i="${i}" class="${i === sel ? "on" : ""}">${x.n}</button>`).join("")}</div><h2>${c.n}</h2><p class="m-lead">${sel === m ? "Основное направление." : "Запасное направление."} ${esc(w.route || "")}</p>${sel === m ? "" : `<button class="m-sec" data-mc="main">Сделать основным</button>`}</div></section><p class="m-cred">${esc(c.cap)}</p>
      <div class="m-figs"><figure class="m-fig"><figcaption>Путь от дома: ${kms(c)} по прямой</figcaption><div class="m-globe sm"><canvas id="mcWGlobe" aria-label="Глобус: путь от Губкина"></canvas><p>Веди вбок, чтобы повернуть</p></div></figure>
      <figure class="m-fig m-visa"><figcaption>Сколько ждать рабочую визу, месяцев</figcaption>${C.map((x, i) => `<div class="m-vr${i === sel ? " on" : ""}"><b>${x.n}</b><span class="m-vt"><i style="width:${x.visa[0] * 10}%"></i>${x.visa[1] ? `<i class="tail" style="width:${(x.visa[1] - x.visa[0]) * 10}%"></i>` : ""}${x.visa[3] ? `<i class="open"></i>` : ""}</span><small>${x.visa[2]}</small></div>`).join("")}<div class="m-vax">${[0, 2, 4, 6, 8, 10].map(n => `<span>${n}</span>`).join("")}</div><p class="m-note">Оценка, не гарантия. Проверено 28 декабря 2026.</p></figure></div>`;
    for (let i = globes.length; i--;) if (!globes[i].cv.isConnected) globes.splice(i, 1); globe($("#mcWGlobe")); }

  /* ---------- меню ---------- */
  const IC = { plan: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", world: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18", eng: "M5 5h14v10H9l-4 4z", jobs: "M4 8h16v11H4zM9 8V5h6v3", more: "M5 12h.01M12 12h.01M19 12h.01" };
  const tabs = [...document.querySelectorAll("#tabs button")].map(b => [b.dataset.tab, b.textContent.trim()]);
  const curTab = () => { const b = $("#tabs button.on"); return b ? b.dataset.tab : "plan"; };
  function nav() { const t = curTab(); root.dataset.tab = t; const ico = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"/></svg>`, quick = [["plan", "Обзор"], ["world", "Страны"], ["eng", "Английский"], ["jobs", "Работа"]];
    $("#mcNav").innerHTML = quick.map(([k, n]) => `<button data-mc="tab" data-t="${k}" class="${k === t ? "on" : ""}">${ico(k)}<span>${n}</span></button>`).join("") + `<button data-mc="more" class="${quick.some(q => q[0] === t) ? "" : "on"}">${ico("more")}<span>Ещё</span></button>`;
    $("#mcMore").innerHTML = `<h3>Все разделы</h3><div>${tabs.map(([k, n]) => `<button data-mc="tab" data-t="${k}" class="${k === t ? "on" : ""}">${k === "plan" ? "Обзор и план" : esc(n)}</button>`).join("")}</div><h3>Цвет оформления</h3><div class="m-throw">${thBtns()}</div><button class="m-sec" data-mc="close">Закрыть</button>`; }
  $("#tabs").addEventListener("click", () => setTimeout(nav, 0));
  $("#mcMore").addEventListener("click", e => { if (e.target.id === "mcMore") e.target.close(); });

  document.addEventListener("click", e => { const b = e.target.closest("[data-mc]"); if (!b) return; const a = b.dataset.mc;
    if (a === "pick") pick(+b.dataset.i);
    else if (a === "main") { S.dest = C[sel].k; G.save(); dest(); world(); G.toast("Основное направление: " + C[sel].n); }
    else if (a === "open") { open = +b.dataset.i; render(); }
    else if (a === "done") { S.tasks[b.dataset.id] = true; G.save(); if (window.FX) { try { const p = FX.mid(b); FX.sparks(p[0], p[1], 22); FX.play("ok"); } catch (x) {} } b.classList.add("ok"); setTimeout(() => { G.renderMonths(); G.renderHero(); }, 300); G.toast("Закрыто ✓"); }
    else if (a === "go") { const t = TAB[b.dataset.c]; if (t) G.gotoTab(t); else { const m = $("#months"); if (m) m.scrollIntoView({ behavior: "smooth" }); } }
    else if (a === "tab") { if ($("#mcMore").open) $("#mcMore").close(); const tb = $(`#tabs [data-tab="${b.dataset.t}"]`); if (tb) tb.click(); scrollTo(0, 0); }
    else if (a === "theme") { const o = $("#mcMore").open; setTheme(+b.dataset.i); if (o && !$("#mcMore").open) $("#mcMore").showModal(); }
    else if (a === "more") $("#mcMore").showModal(); else if (a === "close") $("#mcMore").close(); });

  /* ---------- цветовые темы ---------- */
  const TH = [["Лагуна","#0E2528","#62D3C6","#F2B36B"],["Полночь","#0D1626","#6EA8FF","#FFB454"],["Закат","#1E1420","#FF8A5B","#FFD166"],["Янтарь","#15171A","#FFB000","#5CC8FF"],["Тайга","#101C14","#8BD450","#F4C95D"],["Бордо","#1F1014","#FF6B81","#FFC38B"],["Сирень","#151226","#A78BFA","#5EEAD4"],["Сталь","#121A20","#7DD3FC","#FCA5A5"],["Кофе","#1C1712","#E8B878","#7FD1C1"],["Карьер","#17181A","#FFD400","#FF7A3D"]];
  const thNow = () => { const n = +root.dataset.th; return n >= 1 && n <= TH.length ? n : 1; };
  const thBtns = () => TH.map((t, i) => `<button data-mc="theme" data-i="${i + 1}" class="${i + 1 === thNow() ? "on" : ""}" aria-pressed="${i + 1 === thNow()}"><i style="background:linear-gradient(135deg,${t[2]} 0 50%,${t[3]} 50% 100%);box-shadow:0 0 0 4px ${t[1]}"></i>${t[0]}</button>`).join("");
  function themes() { let f = $("#mcThemes"); if (!f) { f = document.createElement("section"); f.id = "mcThemes"; f.className = "m-themes"; document.querySelector("main").after(f); }
    f.innerHTML = `<h4>Цвет оформления</h4><div>${thBtns()}</div>`; const m = $('meta[name="theme-color"]'); if (m) m.content = TH[thNow() - 1][1]; }
  function setTheme(n) { root.dataset.th = n; try { localStorage.setItem("gg-theme", n); } catch (e) {} themes(); nav(); G.toast("Тема: " + TH[n - 1][0]); }
  window.MC = { render };
  root.dataset.look = "globe"; globe($("#mcGlobe")); dest(); render(); world(); nav(); themes();
})();
