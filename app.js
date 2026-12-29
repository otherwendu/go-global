(function () {
  "use strict";
  const P = window.PLAN;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KEY = "oz-plan-v1";
  /* в кэше могла остаться старая страница без новой разметки: один раз перезагружаем, данные не трогаем */
  if (!document.getElementById("sideTg")) { let once = false; try { once = !sessionStorage.getItem("gg-rl"); sessionStorage.setItem("gg-rl", "1"); } catch (e) {} if (once) location.reload(); return; }

  /* ---------- state ---------- */
  const S = Object.assign({
    tasks: {}, why: "", target: P.defaultTarget, eng: {}, engLog: [], tests: [],
    crm: {}, custom: [], docs: {}, q: {}, words: {}, money: {}, optAll: false, filter: "all", open: {},
    plan: {}, apps: [], docAdd: [], docRm: {}, docSt: {}, pf: []
  }, safeParse(localStorage.getItem(KEY)));
  if (!S.gg) { if (S.target === "2027-12-15") S.target = P.defaultTarget; S.gg = 1; }   // старая дата по умолчанию → лето 2027; свою дату не трогаем
  S.plan = Object.assign({ ed: {}, rm: {}, add: [], mv: {}, mh: {}, when: {} }, S.plan);
  function safeParse(s) { try { return JSON.parse(s) || {}; } catch (e) { return {}; } }
  let saveT;
  function save() { clearTimeout(saveT); saveT = setTimeout(() => localStorage.setItem(KEY, JSON.stringify(S)), 120); }
  let noSave = false;
  addEventListener("pagehide", () => { if (noSave) return; clearTimeout(saveT); localStorage.setItem(KEY, JSON.stringify(S)); });
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };
  const fmt = n => Math.round(n).toLocaleString("ru-RU");
  const todayISO = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 1800); }

  /* ---------- иконки: один набор линейных значков на весь интерфейс ---------- */
  const IC = {
    home: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    plan: '<path d="M4 6h10M4 12h16M4 18h7"/><circle cx="18" cy="6" r="2"/><circle cx="15" cy="18" r="2"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.600 8 7"/>',
    pf: '<rect x="3" y="4" width="18" height="16" rx="2.500"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
    jobs: '<rect x="3" y="7" width="18" height="13" rx="2.500"/><path d="M9 7V5.500A1.500 1.500 0 0 1 10.500 4h3A1.500 1.500 0 0 1 15 5.500V7M3 13h18"/>',
    cv: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    int: '<path d="M21 12a8 8 0 0 1-11.800 7L4 20l1.200-4.500A8 8 0 1 1 21 12z"/><path d="M9 11h6M9 14h3"/>',
    eng: '<path d="M4 5h9M8.500 3v2M6 5c.5 4 3 7 6.500 8.500M11 5c-.5 4-3 7-7 8.500"/><path d="M13 21l4-9 4 9M14.500 18h5"/>',
    words: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4M9 8h6M9 12h4"/>',
    world: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.800 3 2.800 15 0 18M12 3c-2.800 3-2.800 15 0 18"/>',
    money: '<rect x="3" y="6" width="18" height="13" rx="2.500"/><path d="M3 10h18M16 14.500h2"/>',
    docs: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    risk: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17.500v.01"/>',
    more: '<circle cx="5" cy="12" r="1.400"/><circle cx="12" cy="12" r="1.400"/><circle cx="19" cy="12" r="1.400"/>',
    backup: '<path d="M12 4v11M8 8l4-4 4 4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
    chev: '<path d="M14 6l-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  const ic = k => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || ""}</svg>`;
  $$("[data-ic]").forEach(el => { el.outerHTML = ic(el.dataset.ic); });

  /* ---------- навигация: боковое меню, нижняя панель и шторка «Ещё» переключают одни и те же разделы ---------- */
  const TABS = { home: ["Обзор", "From Gubkin to the World"], plan: ["План", "Маршрут и задачи по месяцам"], me: ["Профиль", "Опыт, образование, сертификаты"], pf: ["Портфолио", "Работы с фото на английском"], jobs: ["Работа", "Отклики и работодатели"], cv: ["Резюме", "Шаблоны для LinkedIn и писем"], int: ["Собеседование", "Вопросы и подсказки"], eng: ["Английский", "Часы, тесты, IELTS"], words: ["Глоссарий", "Технический английский"], world: ["Страны", "Канада, Австралия, Новая Зеландия"], money: ["Деньги", "Копилка и прогноз"], docs: ["Документы", "Чеклист, переводы, апостили"], risk: ["Риски", "Что может пойти не так и план Б"] };
  const UI_KEY = "gg-ui", UI = Object.assign({ side: 1 }, safeParse(localStorage.getItem(UI_KEY)));
  const keepUI = () => { try { localStorage.setItem(UI_KEY, JSON.stringify(UI)); } catch (e) {} };
  const setSide = () => { $("#app").classList.toggle("mini", !UI.side); $("#sideTg").setAttribute("aria-label", UI.side ? "Свернуть меню" : "Развернуть меню"); $("#sideTg").title = UI.side ? "Свернуть меню" : "Развернуть меню"; };
  setSide();
  $("#sideTg").addEventListener("click", () => { UI.side = UI.side ? 0 : 1; keepUI(); setSide(); setTimeout(() => dispatchEvent(new Event("resize")), 260); });
  const moreOpen = on => { document.body.classList.toggle("more-open", on); };
  $("#moreBtn").addEventListener("click", () => moreOpen(!document.body.classList.contains("more-open")));
  $("#scrim").addEventListener("click", () => moreOpen(false));
  $("#sideX").addEventListener("click", () => moreOpen(false));
  let curTab = "home";
  function showTab(t, quiet) {
    if (!TABS[t] || !$("#tab-" + t)) return;
    curTab = t; moreOpen(false);
    $$("[data-tab]").forEach(x => x.classList.toggle("on", x.dataset.tab === t));
    $("#moreBtn").classList.toggle("on", !$(`#bnav [data-tab="${t}"]`));
    $$(".tab").forEach(x => x.classList.toggle("on", x.id === "tab-" + t));
    $("#pgTitle").textContent = TABS[t][0]; $("#pgSub").textContent = TABS[t][1]; document.body.dataset.page = t;
    if (!quiet) scrollTo(0, 0);
    const b = $(`#tabs [data-tab="${t}"]`); if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest" });
    if (t === "eng") drawChart();
    if (t === "money") renderMoney();
    if (t === "pf") renderPf();
    if (t === "home") { renderHero(); dispatchEvent(new Event("resize")); }
    try { sessionStorage.setItem("gg-tab", t); } catch (e) {}
  }
  const gotoTab = t => showTab(t);
  document.addEventListener("click", e => { const g = e.target.closest("[data-goto]"); if (g) { gotoTab(g.dataset.goto); return; } const b = e.target.closest("[data-tab]"); if (b) showTab(b.dataset.tab); });

  /* ---------- themes ---------- */
  const THEMES = [
    "linear-gradient(140deg,#0b2236 0%,#1d4566 100%)",
    "linear-gradient(140deg,#3a2a1c 0%,#8a5a32 100%)",
    "linear-gradient(140deg,#0f3a3f 0%,#2a6b6e 100%)",
    "linear-gradient(140deg,#262b45 0%,#4b5486 100%)",
    "linear-gradient(140deg,#3b1f2b 0%,#7d3f55 100%)",
    "linear-gradient(140deg,#1d3324 0%,#4d6b46 100%)",
    "linear-gradient(140deg,#2b2f36 0%,#5b6470 100%)",
    "linear-gradient(140deg,#13293d 0%,#2e5f86 100%)"
  ];

  /* ---------- route ---------- */
  function currentMonthId() {
    const t = todayISO().slice(0, 7);
    if (P.months.some(m => m.id === t)) return t;
    if (t < "2026-12") return "2026-12";
    if (t < "2030") return "2028-b";
    return "2030";
  }
  /* месяцы плана раскладываются по шести этапам тем же правилом, каким выбирается текущий этап */
  const phaseOf = id => id <= "2027-01" ? 0 : id <= "2027-03" ? 1 : id <= "2027-06" ? 2 : id <= "2027-08" ? 3 : id < "2030" ? 4 : 5;
  const routeOpen = {};
  function phaseStats() {
    const cur = phaseOf(currentMonthId());
    return P.phases.map((p, i) => {
      const items = PM.filter(m => phaseOf(m.id) === i).flatMap(m => m.items), n = items.length, d = items.filter(it => S.tasks[it.id]).length;
      const st = n && d === n ? "done" : i <= cur || d ? "doing" : "todo";
      return { p, i, items, n, d, pct: n ? Math.round(d / n * 100) : 0, st, cur: i === cur, when: S.plan.when[i] || p.when };
    });
  }
  const ST_TXT = { done: "Завершён", doing: "В процессе", todo: "Не начат" };
  function renderRoute() {
    const PS = phaseStats();
    $("#route").innerHTML = PS.map(x => {
      const open = routeOpen[x.i] !== undefined ? routeOpen[x.i] : x.cur, left = x.items.filter(it => !S.tasks[it.id]);
      return `<div class="stage ${x.st} ${x.cur ? "now" : ""} ${open ? "open" : ""}" data-ph="${x.i}">
      <div class="st-rail"><span class="st-node">${x.st === "done" ? ic("check") : x.i + 1}</span></div>
      <div class="st-body">
        <button class="st-head" aria-expanded="${open}">
          <span class="st-top"><span class="n">Этап ${x.i + 1}</span><span class="st-badge ${x.st}">${ST_TXT[x.st]}</span>${x.cur ? `<span class="st-badge cur">сейчас</span>` : ""}<span class="st-pct">${x.pct}%</span></span>
          <h4>${x.p.title}</h4><p>${x.p.text}</p>
          <span class="bar"><i style="width:${x.pct}%"></i></span>
          <span class="st-meta"><span>${ic("clock")}${esc(x.when)}</span><span>${x.d} из ${x.n} задач</span>${x.i ? `<span class="dep">после этапа ${x.i}: ${esc(P.phases[x.i - 1].title)}</span>` : `<span class="dep">старт маршрута</span>`}</span>
        </button>
        ${EDIT ? `<label class="when-l">Сроки этапа<input class="when-in" data-ph="${x.i}" value="${esc(x.when)}"></label>` : ""}
        <div class="st-tasks">${x.items.length ? x.items.map(it => taskRow(it, { carry: true, plain: true })).join("") : `<p class="muted small">Задач в плане нет.</p>`}${left.length ? "" : x.n ? `<p class="muted small st-ok">Все задачи этапа закрыты.</p>` : ""}</div>
      </div></div>`;
    }).join("");
  }

  $("#route").addEventListener("change", e => { const i = e.target.dataset.ph; if (i == null || !e.target.classList.contains("when-in")) return; const v = e.target.value.trim(); if (v && v !== P.phases[i].when) S.plan.when[i] = v; else delete S.plan.when[i]; save(); renderRoute(); renderHero(); });
  $("#route").addEventListener("click", e => {
    const task = e.target.closest(".task");
    if (task) { e.preventDefault(); const id = task.dataset.id; S.tasks[id] = !S.tasks[id]; if (!S.tasks[id]) delete S.tasks[id]; save(); renderMonths(); renderHero(); if (window.FX) FX.play(S.tasks[id] ? "ok" : "off"); return; }
    const h = e.target.closest(".st-head"); if (!h) return;
    const st = h.closest(".stage"), i = st.dataset.ph; routeOpen[i] = !st.classList.contains("open"); st.classList.toggle("open", routeOpen[i]); h.setAttribute("aria-expanded", routeOpen[i]);
  });

  /* ---------- months ---------- */
  const hash = str => { let h = 5381; for (let k = 0; k < str.length; k++) h = ((h << 5) + h + str.charCodeAt(k)) | 0; return (h >>> 0).toString(36); };
  const tid = (m, i) => m.tasks[i][2] || m.id + ":" + hash(m.tasks[i][1]);
  let EDIT = false;
  const isYM = id => /^\d{4}-\d{2}$/.test(id);
  const MONTHS_RU = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
  function planMonths() {
    const cm = currentMonthId();
    const list = P.months.map(m => Object.assign({}, m, S.plan.mh[m.id] || {}, { items: [], carry: [], removed: [] }));
    const map = new Map(list.map(m => [m.id, m]));
    const all = [];
    P.months.forEach(m => m.tasks.forEach(([c, t], i) => all.push({ id: tid(m, i), c, t, home: m.id })));
    S.plan.add.forEach(a => all.push({ id: a.id, c: a.c, t: a.t, home: a.m, custom: true }));
    all.forEach(it => {
      const ed = S.plan.ed[it.id]; if (ed) { if (ed.t != null) it.t = ed.t; if (ed.c) it.c = ed.c; }
      let m = S.plan.mv[it.id] || it.home; if (!map.has(m)) m = it.home; if (!map.has(m)) m = list[0].id;
      it.m = m;
      if (S.plan.rm[it.id]) { map.get(m).removed.push(it); return; }
      map.get(m).items.push(it);
    });
    if (isYM(cm) && map.has(cm)) list.forEach(m => { if (isYM(m.id) && m.id < cm) m.items.forEach(it => { if (!S.tasks[it.id]) { it.carried = true; map.get(cm).carry.push(Object.assign({}, it, { from: m.title })); } }); });
    return list;
  }
  function monthStats(m) { const n = m.items.length; let d = 0; m.items.forEach(it => { if (S.tasks[it.id]) d++; }); return { n, d }; }
  function renderFilters() {
    const items = [["all", "Все", "#fff"], ...Object.entries(P.cats).map(([k, v]) => [k, v.name, v.color])];
    $("#filters").innerHTML = items.map(([k, n, c]) => `<button data-f="${k}" class="${S.filter === k ? "on" : ""}"><i style="background:${c}"></i>${n}</button>`).join("");
  }
  $("#filters").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; S.filter = b.dataset.f; save(); renderFilters(); renderMonths();
  });
  const catSel = (c, cls) => `<select class="${cls}">${Object.entries(P.cats).map(([k, v]) => `<option value="${k}" ${k === c ? "selected" : ""}>${v.name}</option>`).join("")}</select>`;
  function taskRow(it, opts = {}) {
    const cat = P.cats[it.c] || P.cats.life, on = !!S.tasks[it.id];
    if (EDIT && !opts.carry) return `<div class="etask" data-id="${it.id}">
        <textarea class="et" rows="2">${esc(it.t)}</textarea>
        <div class="erow">${catSel(it.c, "ec")}<select class="em">${PM.map(m => `<option value="${m.id}" ${m.id === it.m ? "selected" : ""}>${esc(m.title)}</option>`).join("")}</select><button class="edel" aria-label="Удалить задачу">🗑</button></div></div>`;
    return `<label class="task ${on ? "on" : ""}" data-id="${it.id}"><input type="checkbox" ${on ? "checked" : ""}><span class="box"></span>
          <span class="t"><span class="cat" style="background:${cat.color}26;color:${cat.color}">${cat.name}</span>${opts.carry && !opts.plain ? `<span class="cat from">из: ${esc(it.from)}</span>` : ""}${esc(it.t)}</span></label>`;
  }
  let PM = [];
  function renderMonths() {
    const cm = currentMonthId(); PM = planMonths();
    $("#editBtn").textContent = EDIT ? "Готово" : "Править план";
    $("#editBtn").classList.toggle("on", EDIT);
    $("#resetPlan").hidden = !EDIT;
    $("#editHint").textContent = EDIT ? "открой месяц · меняй текст, категорию, месяц · 🗑 убрать" : "";
    renderRoute();
    $("#months").innerHTML = PM.map((m, mi) => {
      const st = monthStats(m), pct = st.n ? Math.round(st.d / st.n * 100) : 0;
      const isOpen = S.open[m.id] !== undefined ? S.open[m.id] : m.id === cm;
      const flt = it => S.filter === "all" || S.filter === it.c;
      const carried = m.items.filter(it => it.carried).length;
      let body = "";
      if (EDIT) body += `<div class="mh-edit" data-m="${m.id}"><label>Название<input data-k="title" value="${esc(m.title)}"></label><label>Метка<input data-k="tag" value="${esc(m.tag)}"></label><label class="w">Главное за месяц<input data-k="hero" value="${esc(m.hero)}"></label></div>`;
      if (!EDIT && m.carry.length) { const cs = m.carry.filter(flt); if (cs.length) body += `<div class="carryh">Хвосты с прошлых месяцев · ${cs.length}</div>` + cs.map(it => taskRow(it, { carry: true })).join("") + `<div class="carryh">Этот месяц</div>`; }
      const own = m.items.filter(flt);
      body += own.map(it => taskRow(it)).join("") || (EDIT ? "" : `<p class="muted" style="padding:10px">В этом месяце нет задач этой категории.</p>`);
      if (!EDIT && carried) body += `<p class="muted small carrynote">${carried} ${plural(carried, "незакрытая задача перенесена", "незакрытые задачи перенесены", "незакрытых задач перенесены")} в текущий месяц.</p>`;
      if (EDIT) {
        body += `<div class="eadd" data-m="${m.id}">${catSel("docs", "nc")}<textarea class="nt" rows="2" placeholder="Новая задача…"></textarea><button class="pill nadd">+ Добавить</button></div>`;
        if (m.removed.length) body += `<button class="pill ghost restore" data-m="${m.id}">Вернуть удалённые (${m.removed.length})</button>`;
      }
      return `<article class="month ${isOpen ? "open" : ""} ${m.id === cm ? "current" : ""} ${pct === 100 ? "done" : ""}" data-m="${m.id}">
        <div class="mhead" style="--mbg:${THEMES[mi % THEMES.length]}">
          <div class="mtag">${esc(m.tag)}</div>
          <div class="mtitle">${esc(m.title)}${m.id === cm ? '<span class="now">СЕЙЧАС</span>' : ""}${pct === 100 ? " ✅" : ""}</div>
          <div class="mhero">${esc(m.hero)}</div>
          <div class="mprog"><div class="bar"><i style="width:${pct}%"></i></div><span>${st.d}/${st.n}</span></div>
        </div>
        <div class="mbody">${body}</div></article>`;
    }).join("");
    updateTotals();
  }
  $("#editBtn").addEventListener("click", () => { EDIT = !EDIT; renderMonths(); if (!EDIT) toast("План сохранён ✓"); });
  $("#resetPlan").addEventListener("click", () => {
    if (!confirm("Вернуть исходный план? Твои правки задач, дат и месяцев пропадут. Галочки останутся.")) return;
    S.plan = { ed: {}, rm: {}, add: [], mv: {}, mh: {}, when: {} }; save(); renderMonths(); renderHero(); toast("Исходный план вернул");
  });
  function findItem(id) { for (const m of PM) { const it = m.items.find(x => x.id === id) || m.removed.find(x => x.id === id); if (it) return it; } return null; }
  $("#months").addEventListener("change", e => {
    const row = e.target.closest(".etask"), mh = e.target.closest(".mh-edit");
    if (mh) {
      const id = mh.dataset.m, k = e.target.dataset.k, base = P.months.find(x => x.id === id), v = e.target.value.trim();
      const o = S.plan.mh[id] = S.plan.mh[id] || {}; if (v && v !== base[k]) o[k] = v; else delete o[k]; if (!Object.keys(o).length) delete S.plan.mh[id];
      save(); renderMonths(); renderHero(); return;
    }
    if (!row) return;
    const id = row.dataset.id, it = findItem(id); if (!it) return;
    const add = S.plan.add.find(a => a.id === id);
    if (e.target.classList.contains("et")) { const v = e.target.value.trim(); if (!v) { e.target.value = it.t; return; } if (add) add.t = v; else (S.plan.ed[id] = S.plan.ed[id] || {}).t = v; }
    if (e.target.classList.contains("ec")) { if (add) add.c = e.target.value; else (S.plan.ed[id] = S.plan.ed[id] || {}).c = e.target.value; }
    if (e.target.classList.contains("em")) { if (add) add.m = e.target.value; else if (e.target.value === id.split(":")[0]) delete S.plan.mv[id]; else S.plan.mv[id] = e.target.value; toast("Перенёс в " + PM.find(m => m.id === e.target.value).title); }
    save(); renderMonths(); renderHero();
  });
  $("#months").addEventListener("click", e => {
    const del = e.target.closest(".edel");
    if (del) { const id = del.closest(".etask").dataset.id, i = S.plan.add.findIndex(a => a.id === id); if (i >= 0) S.plan.add.splice(i, 1); else S.plan.rm[id] = 1; delete S.tasks[id]; save(); renderMonths(); renderHero(); toast("Задачу убрал"); return; }
    const nadd = e.target.closest(".nadd");
    if (nadd) { const box = nadd.closest(".eadd"), t = $(".nt", box).value.trim(); if (!t) { $(".nt", box).focus(); return; } S.plan.add.push({ id: "u" + Date.now().toString(36), m: box.dataset.m, c: $(".nc", box).value, t }); save(); renderMonths(); renderHero(); toast("Задачу добавил"); return; }
    const rs = e.target.closest(".restore");
    if (rs) { const m = PM.find(x => x.id === rs.dataset.m); m.removed.forEach(it => delete S.plan.rm[it.id]); save(); renderMonths(); renderHero(); return; }
    const head = e.target.closest(".mhead");
    if (head) { const art = head.parentElement, id = art.dataset.m; art.classList.toggle("open"); S.open[id] = art.classList.contains("open"); save(); return; }
    const task = e.target.closest(".task");
    if (task) {
      e.preventDefault();
      const id = task.dataset.id; S.tasks[id] = !S.tasks[id]; if (!S.tasks[id]) delete S.tasks[id]; save();
      const before = PM.find(m => m.items.some(x => x.id === id));
      renderMonths(); renderHero();
      const m = PM.find(x => x.id === (before && before.id)), st = m && monthStats(m);
      const el = $$("#months .task").find(x => x.dataset.id === id), fx = window.FX;
      if (S.tasks[id]) { if (el) { el.classList.add("just"); if (fx) { const p = fx.mid($(".box", el)); fx.sparks(p[0], p[1], 24); } } if (fx) fx.play("ok"); if (navigator.vibrate) navigator.vibrate(12); }
      else if (fx) fx.play("off");
      if (S.tasks[id] && st && st.n && st.d === st.n) { confetti(); toast(m.title + " — закрыт! 🔥"); if (fx) fx.stamp($(`#months .month[data-m="${m.id}"]`), "CLEARED"); }
    }
  });
  function updateTotals() {
    let n = 0, d = 0; PM.forEach(m => { const s = monthStats(m); n += s.n; d += s.d; });
    const pc = n ? Math.round(d / n * 100) : 0;
    $("#totalPct").textContent = pc + "%"; $("#dPlanBar").style.width = pc + "%"; $("#dPlanSub").textContent = `${d} из ${n} задач`;
  }
  function confetti() {
    const cols = ["#4c8dff", "#f0a93b", "#3ecf8e", "#8fb8ff", "#ffd28a", "#fff"];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement("i"); c.className = "confetti";
      c.style.left = Math.random() * 100 + "vw"; c.style.background = cols[i % cols.length];
      c.style.animationDuration = (1.8 + Math.random() * 1.8) + "s"; c.style.animationDelay = Math.random() * .3 + "s";
      document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
    }
  }

  /* ---------- hero counters ---------- */
  const td = $("#targetDate"); td.value = S.target;
  $("#passStub").addEventListener("click", e => { if (e.target !== td) { e.preventDefault(); try { td.showPicker ? td.showPicker() : td.focus(); } catch (x) { td.focus(); } } });
  td.addEventListener("blur", () => { if (td.value && td.value !== S.target) td.dispatchEvent(new Event("change")); });
  td.addEventListener("change", () => { if (!td.value) { td.value = S.target; return; } S.target = td.value; save(); updDays(); renderPiggy(); renderMoney(); renderHero(); toast("Дата вылета: " + dLong(S.target)); });
  const dLong = iso => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MON_GEN[m - 1]} ${y}`; };
  function updDays() {
    const d = Math.ceil((new Date(S.target + "T00:00:00") - new Date()) / 864e5);
    const dl = $("#daysLeft"), txt = isNaN(d) ? "—" : d > 0 ? String(d) : "🛫";
    dl.dataset.n = txt; dl.innerHTML = /^\d+$/.test(txt) ? txt.split("").map(c => `<i>${c}</i>`).join("") : txt;
    const t0 = new Date(P.start + "T00:00:00"), t1 = new Date(S.target + "T00:00:00"), k = t1 > t0 ? Math.max(.03, Math.min(1, (Date.now() - t0) / (t1 - t0))) : 1;   // самолётик: сколько пути уже пройдено
    $("#cdFill").style.width = $("#cdPlane").style.left = (k * 100).toFixed(1) + "%";
    $("#cdFrom").textContent = P.start.slice(8) + "." + P.start.slice(5, 7) + "." + P.start.slice(2, 4);
    const dt = $("#depTxt"); if (dt) dt.textContent = S.target ? dLong(S.target) : "—";
    $("#daysLbl").textContent = isNaN(d) || d <= 0 ? "до вылета" : plural(d, "день", "дня", "дней") + " до вылета";
    $("#topDays").textContent = isNaN(d) ? "" : d > 0 ? `${d} ${plural(d, "день", "дня", "дней")} до вылета` : "время вылета";
  }
  const why = $("#why"); why.value = S.why; why.addEventListener("input", () => { S.why = why.value; save(); });

  /* ---------- profile ---------- */
  const mdiff = (a, b) => (new Date(b) - new Date(a)) / 864e5 / 30.44;
  const dru = s => s.split("-").reverse().join(".");
  function yrs(m) { const y = Math.floor(m / 12), r = Math.round(m % 12); return (y ? y + " г " : "") + (r ? r + " мес" : ""); }
  function renderExp() {
    const all = [...P.experience.core, ...P.experience.related];
    const t0 = new Date("2020-08-01"), t1 = new Date("2027-09-01"), span = t1 - t0;
    const row = (j, core) => {
      const m = mdiff(j.from, j.to), l = (new Date(j.from) - t0) / span * 100, w = (new Date(j.to) - new Date(j.from)) / span * 100;
      return `<div class="job ${j.planned ? "planned" : ""}"><div class="o">${j.org}</div><div class="m">${m.toFixed(1)} мес</div>
        <div class="r">${j.role}</div>${j.en ? `<div class="e">${j.en}</div>` : "<div></div>"}
        <div class="d">${dru(j.from)} — ${dru(j.to)}${j.planned ? " (с планом до конца августа 2027)" : ""}</div>
        <div class="tl"><i style="left:${l}%;width:${w}%"></i></div></div>`;
    };
    $("#expCore").innerHTML = P.experience.core.map(j => row(j, true)).join("");
    $("#expRel").innerHTML = P.experience.related.map(j => row(j, false)).join("");
    const core = P.experience.core.reduce((s, j) => s + mdiff(j.from, j.to), 0);
    const rel = P.experience.related.reduce((s, j) => s + mdiff(j.from, j.to), 0);
    $("#kCore").textContent = yrs(core); $("#kAll").textContent = yrs(core + rel);
  }

  /* ---------- english ---------- */
  const GOAL = 450;
  const engTotal = () => Object.values(S.eng).reduce((a, b) => a + b, 0);
  function renderEng() {
    const t = engTotal();
    $("#engHours").textContent = fmt(t);
    $("#engBar").style.width = Math.min(100, t / GOAL * 100) + "%";
    $("#engTxt").textContent = (Math.round(t * 10) / 10) + " / " + GOAL + " ч";
    const cells = [], now = new Date(); now.setHours(0, 0, 0, 0);
    const start = new Date(now); start.setDate(now.getDate() - 83);
    for (let i = 0; i < 84; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      const h = S.eng[k] || 0, a = h ? Math.min(1, .25 + h / 2.5) : 0;
      cells.push(`<i title="${k}: ${h} ч" style="${h ? `background:rgba(76,141,255,${a})` : ""}"></i>`);
    }
    $("#heat").innerHTML = cells.join("");
    const m0 = mondayISO(), wk = Object.entries(S.eng).filter(([k]) => k >= m0).reduce((a, [, v]) => a + v, 0), days = Object.values(S.eng).filter(v => v > 0).length, n1 = x => String(Math.round(x * 10) / 10).replace(".", ",");
    $("#engStats").innerHTML = [[n1(t) + " ч", "всего из " + GOAL], [n1(wk) + " ч", "за эту неделю"], [engStreak() + " " + plural(engStreak(), "день", "дня", "дней"), "серия подряд"], [days ? n1(t / days) + " ч" : "—", "в среднем за день занятий"]].map(([k, l]) => `<div class="stat"><b>${k}</b><span>${l}</span></div>`).join("");
    $("#dEngBar").style.width = Math.min(100, t / GOAL * 100) + "%"; $("#dEngSub").textContent = `из ${GOAL} ч · ${Math.round(Math.min(100, t / GOAL * 100))}%`;
  }
  $$("[data-add]").forEach(b => b.addEventListener("click", () => {
    const k = todayISO(), v = +b.dataset.add; S.eng[k] = (S.eng[k] || 0) + v; S.engLog.push([k, v]); save(); renderEng(); renderHero(); toast("+" + v + " ч английского 💪");
  }));
  $("#engUndo").addEventListener("click", () => {
    const l = S.engLog.pop(); if (!l) return; S.eng[l[0]] = Math.max(0, (S.eng[l[0]] || 0) - l[1]); if (!S.eng[l[0]]) delete S.eng[l[0]]; save(); renderEng(); renderHero();
  });
  $("#tDate").value = todayISO();
  $("#tAdd").addEventListener("click", () => {
    const v = id => parseFloat($(id).value);
    const t = { d: $("#tDate").value, L: v("#tL"), R: v("#tR"), W: v("#tW"), S: v("#tS") };
    if (!t.d || [t.L, t.R, t.W, t.S].some(x => isNaN(x))) { toast("Заполни дату и 4 балла"); return; }
    S.tests.push(t); S.tests.sort((a, b) => a.d < b.d ? -1 : 1); save(); ["#tL", "#tR", "#tW", "#tS"].forEach(i => $(i).value = ""); renderTests();
  });
  function renderTests() {
    $("#testList").innerHTML = S.tests.map((t, i) => {
      const min = Math.min(t.L, t.R, t.W, t.S);
      return `<div class="li"><b>${dru(t.d)}</b> L ${t.L} · R ${t.R} · W ${t.W} · S ${t.S} <span class="muted">min ${min}</span><button class="x" data-del="${i}">×</button></div>`;
    }).join("") || `<p class="muted">Пока нет тестов. Первый — в феврале.</p>`;
    renderBands(); drawChart();
  }
  function renderBands() {
    const t = S.tests[S.tests.length - 1]; if (!t) { $("#bandBox").innerHTML = ""; return; }
    const B = [["L", "Listening", "#4c8dff"], ["R", "Reading", "#a78bfa"], ["W", "Writing", "#f0a93b"], ["S", "Speaking", "#3ecf8e"]];
    const min = Math.min(t.L, t.R, t.W, t.S), weak = B.find(b => t[b[0]] === min);
    $("#bandBox").innerHTML = `<div class="bands">${B.map(([k, n, c]) => `<div class="band ${t[k] === min && min < 6 ? "weak" : ""}"><span>${n}</span><div class="bt"><i style="width:${t[k] / 9 * 100}%;background:${c}"></i><em style="left:${6 / 9 * 100}%"></em></div><b>${t[k]}</b></div>`).join("")}</div>
      <p class="bandtip">${min >= 6 ? "✅ Все четыре части на 6.0+ — цель для ПМЖ закрыта." : `Слабое место — <b>${weak[1]}</b>: ${min}, до 6.0 не хватает ${(6 - min).toFixed(1).replace(".", ",")}. Ставь его в вечерние часы чаще остальных.`}${min < 5 ? " Для визы нужно минимум 5.0 по каждой части." : ""}</p>`;
  }
  $("#testList").addEventListener("click", e => { const b = e.target.closest("[data-del]"); if (!b) return; S.tests.splice(+b.dataset.del, 1); save(); renderTests(); });
  function drawChart() {
    const cv = $("#testChart"); if (!cv.offsetParent) return;
    const dpr = Math.min(devicePixelRatio || 1, 3), W = cv.clientWidth, H = 220;
    cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = { l: 30, r: 10, t: 10, b: 24 }, y = v => pad.t + (9 - v) / 6 * (H - pad.t - pad.b);
    c.clearRect(0, 0, W, H); c.font = "11px Inter,-apple-system,system-ui"; c.fillStyle = "#7d8696";
    for (let v = 3; v <= 9; v++) { c.strokeStyle = "rgba(255,255,255,.07)"; c.beginPath(); c.moveTo(pad.l, y(v)); c.lineTo(W - pad.r, y(v)); c.stroke(); c.fillText(v, 8, y(v) + 4); }
    [[5, "#f0a93b"], [6, "#3ecf8e"], [7, "#a78bfa"]].forEach(([v, col]) => { c.strokeStyle = col; c.setLineDash([5, 5]); c.globalAlpha = .7; c.beginPath(); c.moveTo(pad.l, y(v)); c.lineTo(W - pad.r, y(v)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; });
    const T = S.tests; if (!T.length) { c.fillStyle = "#7d8696"; c.fillText("Добавь первый пробный тест — здесь появится график", pad.l + 10, H / 2); return; }
    const x = i => T.length === 1 ? (W / 2) : pad.l + 10 + i / (T.length - 1) * (W - pad.l - pad.r - 20);
    [["L", "#4c8dff"], ["R", "#a78bfa"], ["W", "#f0a93b"], ["S", "#3ecf8e"]].forEach(([k, col]) => {
      c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); T.forEach((t, i) => i ? c.lineTo(x(i), y(t[k])) : c.moveTo(x(i), y(t[k]))); c.stroke();
      c.fillStyle = col; T.forEach((t, i) => { c.beginPath(); c.arc(x(i), y(t[k]), 3.5, 0, 6.283); c.fill(); });
    });
    c.fillStyle = "#7d8696"; T.forEach((t, i) => c.fillText(dru(t.d).slice(0, 5), x(i) - 14, H - 6));
  }
  addEventListener("resize", () => drawChart());

  /* ---------- jobs ---------- */
  const STATUSES = [["", "—", "#5d6676"], ["look", "Изучаю", "#94a3b8"], ["sent", "Отклик", "#4c8dff"], ["reply", "Ответили", "#a78bfa"], ["int", "Собеседование", "#f0a93b"], ["offer", "Оффер 🎉", "#3ecf8e"], ["no", "Отказ", "#f2555a"]];
  let crmQ = "", crmF = "all";
  function allEmps() { return [...P.employers, ...S.custom]; }
  function renderCRM() {
    const emps = allEmps(), stOf = e => (S.crm[e.n] || {}).st || "", q = crmQ.trim().toLowerCase();
    $("#crmF").innerHTML = [["all", "Все", emps.length], ...STATUSES.map(s => [s[0] || "none", s[0] ? s[1].replace(" 🎉", "") : "Без статуса", emps.filter(e => stOf(e) === s[0]).length])].filter(x => x[0] === "all" || x[2] || x[0] === crmF).map(([k, n, c]) => `<button data-f="${k}" class="${crmF === k ? "on" : ""}">${n}<b>${c}</b></button>`).join("");
    const shown = emps.filter(e => (crmF === "all" || (stOf(e) || "none") === crmF) && (!q || (e.n + " " + (e.t || "") + " " + ((S.crm[e.n] || {}).note || "")).toLowerCase().includes(q)));
    $("#crm").innerHTML = shown.map((e, i) => {
      const c = S.crm[e.n] || {}, st = STATUSES.find(s => s[0] === (c.st || "")) || STATUSES[0];
      return `<div class="emp" style="--st:${st[2]}" data-n="${encodeURIComponent(e.n)}">
        <div><div class="n">${e.u ? `<a href="${e.u}" target="_blank" rel="noopener">${e.n} ↗</a>` : e.n}</div><div class="t">${e.t || "Своя компания"}</div></div>
        <select>${STATUSES.map(s => `<option value="${s[0]}" ${s[0] === (c.st || "") ? "selected" : ""}>${s[1]}</option>`).join("")}</select>
        <input placeholder="Заметка: контакт, дата отклика, вакансия…" value="${(c.note || "").replace(/"/g, "&quot;")}">${c.sentAt ? `<div class="sent">отклик ${dru(c.sentAt)}</div>` : ""}</div>`;
    }).join("") || `<div class="empty">Никого не нашёл. Сбрось поиск или фильтр.</div>`;
    renderFunnel(); renderWeek();
    $("#coList").innerHTML = allEmps().map(e => `<option value="${esc(e.n)}">`).join("");
  }
  const mondayISO = (d = new Date()) => { const x = new Date(d); x.setHours(12); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const addD = (iso, n) => { const x = new Date(iso + "T12:00:00"); x.setDate(x.getDate() + n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  function renderWeek() {
    const goal = 20, m0 = mondayISO(), cnt = m => S.apps.filter(a => a.d >= m && a.d < addD(m, 7)).length, now = cnt(m0);
    $("#wkTxt").textContent = `${now} / ${goal}`;
    $("#wkBar").style.width = Math.min(100, now / goal * 100) + "%";
    const ws = []; for (let k = 7; k >= 0; k--) ws.push(addD(m0, -7 * k));
    const mx = Math.max(goal, ...ws.map(cnt));
    $("#wkHist").innerHTML = S.apps.length ? ws.map(w => { const v = cnt(w); return `<div class="wk ${w === m0 ? "cur" : ""}"><i style="height:${Math.max(4, v / mx * 100)}%" class="${v >= goal ? "ok" : ""}"></i><span>${v}</span><small>${dru(w).slice(0, 5)}</small></div>`; }).join("") : "";
  }
  function logApp(n, j) {
    S.apps.push({ d: todayISO(), n, j: j || "" });
    const c = S.crm[n] = S.crm[n] || {};
    if (!c.st || c.st === "look") c.st = "sent";
    c.sentAt = todayISO();
    if (j) c.note = c.note ? (c.note.includes(j) ? c.note : c.note + " · " + j) : j;
  }
  $("#quickAdd").addEventListener("click", () => {
    const n = $("#quickCo").value.trim(), j = $("#quickJob").value.trim(); if (!n) { $("#quickCo").focus(); toast("Впиши компанию"); return; }
    const ex = allEmps().find(e => e.n.toLowerCase() === n.toLowerCase()), name = ex ? ex.n : n;
    if (!ex) S.custom.push({ n: name, t: "" });
    logApp(name, j); $("#quickCo").value = ""; $("#quickJob").value = ""; save(); renderCRM();
    const w = S.apps.filter(a => a.d >= mondayISO()).length; toast(w >= 20 ? "20 откликов за неделю — норма взята 🔥" : `Отклик №${w} на этой неделе 💪`);
  });
  $("#crmQ").addEventListener("input", e => { crmQ = e.target.value; renderCRM(); });
  $("#crmF").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; crmF = b.dataset.f; renderCRM(); });
  $("#crm").addEventListener("change", e => {
    const row = e.target.closest(".emp"); if (!row) return; const n = decodeURIComponent(row.dataset.n);
    S.crm[n] = S.crm[n] || {};
    if (e.target.tagName === "SELECT") { const was = S.crm[n].st; S.crm[n].st = e.target.value; if (e.target.value === "sent" && was !== "sent" && !S.crm[n].sentAt) logApp(n); if (e.target.value === "offer") { confetti(); toast("ОФФЕР! 🇦🇺"); } }
    else S.crm[n].note = e.target.value;
    save(); renderCRM();
  });
  $("#addEmp").addEventListener("click", () => {
    const v = $("#newEmp").value.trim(); if (!v) return; if (allEmps().some(e => e.n === v)) { toast("Уже есть"); return; }
    S.custom.push({ n: v, t: "" }); $("#newEmp").value = ""; save(); renderCRM();
  });
  function renderFunnel() {
    const cnt = k => Object.values(S.crm).filter(c => c.st === k).length;
    const sent = ["sent", "reply", "int", "offer", "no"].reduce((s, k) => s + cnt(k), 0);
    const wk = S.apps.filter(a => a.d >= mondayISO()).length; $("#dApps").textContent = S.apps.length; $("#dAppsSub").textContent = `${wk} из 20 за неделю`; $("#dAppsBar").style.width = Math.min(100, wk / 20 * 100) + "%";
    const data = [["Откликов", sent], ["Ответили", cnt("reply") + cnt("int") + cnt("offer")], ["Собеседований", cnt("int") + cnt("offer")], ["Офферов", cnt("offer")]];
    $("#funnel").innerHTML = data.map(([t, k]) => `<div class="funnel"><div class="k">${k}</div><div class="t">${t}</div></div>`).join("");
  }
  $("#boards").innerHTML = P.boards.map(b => `<a href="${b.u}" target="_blank" rel="noopener">${b.n} ↗<small>${b.t}</small></a>`).join("");

  /* ---------- money: piggy bank in USD on Bybit + forecast ---------- */
  const PG_GOAL = 800000;
  const pgStart = () => S.money.start || "2027-01";
  const MON_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const MON_PREP = ["январе", "феврале", "марте", "апреле", "мае", "июне", "июле", "августе", "сентябре", "октябре", "ноябре", "декабре"];
  const MON_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const ymi = k => +k.slice(0, 4) * 12 + (+k.slice(5, 7) - 1);
  const ymName = (i, arr) => arr[i % 12] + " " + Math.floor(i / 12);
  if (!S.piggy) S.piggy = { log: [], rate: 80 };
  if (S.piggy.moto && !S.piggy.motoBuy) S.piggy.motoBuy = S.piggy.moto;
  delete S.piggy.moto;
  if (S.money.mMonthly === undefined) S.money.mMonthly = 100000;
  if (S.money.extra === undefined) S.money.extra = 20000;
  const salary = () => +S.money.mMonthly || 0, extra = () => +S.money.extra || 0, monthly = () => salary() + extra();
  const pgUsd = () => S.piggy.log.reduce((a, e) => a + e[1], 0);
  const rateUsd = () => +S.piggy.rate || 0;
  const motoBuy = () => +S.piggy.motoBuy || 0, motoSell = () => +S.piggy.motoSell || 0;
  const motoHeld = () => (motoBuy() && !motoSell() ? motoBuy() : 0);
  function piggyRub() { return pgUsd() * rateUsd() + motoHeld(); }

  $("#pgGoalTxt").textContent = fmt(PG_GOAL);
  $("#pgRate").value = S.piggy.rate;
  $("#pgMotoBuy").value = S.piggy.motoBuy || "";
  $("#pgMotoSell").value = S.piggy.motoSell || "";
  $("#mMonthly").value = S.money.mMonthly;
  $("#mExtra").value = S.money.extra;
  $("#mStart").value = pgStart();
  $("#mStart").addEventListener("change", e => { if (/^\d{4}-\d{2}$/.test(e.target.value)) { S.money.start = e.target.value; save(); renderPiggy(); renderMoney(); renderHero(); } });
  const bindNum = (id, set) => $("#" + id).addEventListener("input", e => { set(e.target.value === "" ? "" : +e.target.value); save(); renderPiggy(); renderMoney(); if (typeof renderHero === "function") renderHero(); });
  bindNum("pgRate", v => { S.piggy.rate = v; S.piggy.rateAuto = false; rateLabel(); });
  bindNum("pgMotoBuy", v => S.piggy.motoBuy = v);
  bindNum("pgMotoSell", v => S.piggy.motoSell = v);
  bindNum("mMonthly", v => S.money.mMonthly = v);
  bindNum("mExtra", v => S.money.extra = v);
  function rateLabel() {
    $("#rateSrc").innerHTML = S.piggy.rateAuto === false ? `<button class="linkb" id="rateCbr">↻ курс ЦБ</button>` : S.piggy.rateDate ? `<span class="okc">· ЦБ на ${dru(S.piggy.rateDate).slice(0, 5)}</span>` : "";
  }
  $("#rateSrc").addEventListener("click", e => { if (e.target.id === "rateCbr") { e.preventDefault(); S.piggy.rateAuto = true; S.piggy.rateDay = ""; save(); cbrRate(true); } });
  async function cbrRate(force) {
    rateLabel();
    if (S.piggy.rateAuto === false || (!force && S.piggy.rateDay === todayISO())) return;
    try {
      const r = await fetch("https://www.cbr-xml-daily.ru/daily_json.js", { cache: "no-store" }); if (!r.ok) throw 0;
      const j = await r.json(), v = j && j.Valute && j.Valute.USD && j.Valute.USD.Value; if (!(v > 0)) throw 0;
      if (S.piggy.rateAuto === false) return;
      S.piggy.rate = Math.round(v * 100) / 100; S.piggy.rateDay = todayISO(); S.piggy.rateDate = String(j.Date).slice(0, 10); save();
      $("#pgRate").value = S.piggy.rate; rateLabel(); renderPiggy(); renderMoney(); renderHero(); renderWorld();
      if (force) toast("Курс ЦБ: " + String(S.piggy.rate).replace(".", ",") + " ₽");
    } catch (e) { if (force) toast("Не достал курс — нет интернета?"); }
  }
  $("#optAll").checked = !!S.optAll; $("#optAll").addEventListener("change", e => { S.optAll = e.target.checked; save(); renderMoney(); });

  function pgAdd(sign) {
    const a = +$("#pgAmt").value;
    if (!(a > 0)) { $("#pgAmt").focus(); return; }
    S.piggy.log.push([todayISO(), sign * a, $("#pgNote").value.trim()]);
    $("#pgAmt").value = ""; $("#pgNote").value = "";
    save(); renderPiggy(); renderMoney(); renderHero(); toast(sign > 0 ? "+" + fmt(a) + " $ в копилку 💰" : "−" + fmt(a) + " $ из копилки");
  }
  $("#pgIn").addEventListener("click", () => pgAdd(1));
  $("#pgOut").addEventListener("click", () => pgAdd(-1));
  $("#pgList").addEventListener("click", e => {
    const b = e.target.closest("[data-del]"); if (!b) return;
    S.piggy.log.splice(+b.dataset.del, 1); save(); renderPiggy(); renderMoney(); renderHero();
  });

  /* months of saving left: from January 2027 (or now) up to the departure month */
  function savingMonths() {
    const now = ymi(todayISO()), start = ymi(pgStart()), dep = ymi(S.target || P.defaultTarget);
    let from = Math.max(now, start);
    if (from === now && S.piggy.log.some(e => e[1] > 0 && ymi(e[0]) === now)) from++;
    return { from, n: Math.max(0, dep - from), dep };
  }
  function goalMonth(m = monthly()) {
    const { from, dep } = savingMonths();
    let acc = piggyRub();
    if (acc >= PG_GOAL) return "уже";
    for (let i = from; i < dep; i++) { acc += m; if (acc >= PG_GOAL) return i; }
    return null;
  }

  function renderPiggy() {
    const rate = rateUsd(), usd = pgUsd(), tot = piggyRub(), m = monthly();
    const now = ymi(todayISO()), start = ymi(pgStart());
    let plan;
    if (now < start) plan = `Старт — ${MONTHS_RU[start % 12].toLowerCase()} ${Math.floor(start / 12)}: по ${fmt(m)} ₽ в месяц (${fmt(salary())} + ${fmt(extra())} доп.).`;
    else {
      const exp = Math.min(PG_GOAL, m * (now - start + 1)), diff = tot - exp;
      plan = `По плану к концу ${ymName(now, MON_GEN)} — ${fmt(exp)} ₽. ` + (diff >= 0 ? `✅ Опережаешь на ${fmt(diff)} ₽.` : `Отстаёшь на ${fmt(-diff)} ₽ ≈ ${rate ? fmt(-diff / rate) : "—"} $.`);
    }
    $("#pgResult").innerHTML = `<b>${fmt(tot)} ₽</b> из ${fmt(PG_GOAL)} ₽ · ${Math.round(Math.max(0, Math.min(100, tot / PG_GOAL * 100)))}%<br>` +
      `<span class="muted">На Bybit: ${fmt(usd)} $ ≈ ${fmt(usd * rate)} ₽${motoHeld() ? " · в мотоцикле: " + fmt(motoHeld()) + " ₽" : ""}. ${plan}</span>`;
    $("#pgBar").style.width = Math.max(0, Math.min(100, tot / PG_GOAL * 100)) + "%";
    const pcS = Math.round(Math.max(0, Math.min(100, tot / PG_GOAL * 100)));
    $("#dSav").textContent = fmt(tot) + " ₽"; $("#dSavBar").style.width = pcS + "%"; $("#dSavSub").textContent = `из ${fmt(PG_GOAL)} ₽ · ${pcS}%`;
    const dd = k => k.slice(8, 10) + "." + k.slice(5, 7) + "." + k.slice(2, 4);
    $("#pgList").innerHTML = S.piggy.log.map((e, i) => [e, i]).reverse().slice(0, 12).map(([e, i]) =>
      `<div class="cost"><span>${dd(e[0])}${e[2] ? " · " + e[2].replace(/[<>&]/g, "") : ""}</span><b style="color:${e[1] > 0 ? "var(--ok)" : "var(--bad)"}">${e[1] > 0 ? "+" : "−"}${fmt(Math.abs(e[1]))} $ <button class="pg-del" data-del="${i}" aria-label="Удалить">×</button></b></div>`).join("");
  }

  function renderMoney() {
    const rate = rateUsd(), usd = pgUsd(), m = monthly(), { from, n } = savingMonths();
    const saved = m * n, total = piggyRub() + saved, gm = goalMonth();
    const row = (t, v) => `<div class="cost"><span>${t}</span><b>${v}</b></div>`;
    const span = n ? ` (${MON_SHORT[from % 12]}–${MON_SHORT[(from + n - 1) % 12]})` : "";
    let moto;
    if (!motoBuy()) moto = row("Мотоцикл — впишешь в копилке, когда купишь", "—");
    else if (!motoSell()) moto = row(`Мотоцикл куплен за ${fmt(motoBuy())} ₽, пока у тебя`, "+" + fmt(motoBuy()) + " ₽");
    else { const d = motoSell() - motoBuy(); moto = row(`Мотоцикл: купил за ${fmt(motoBuy())}, продал за ${fmt(motoSell())}`, (d < 0 ? "−" : "+") + fmt(Math.abs(d)) + " ₽ (уже в копилке)"); }
    const goalTxt = gm === "уже" ? "✅ цель уже взята" : gm === null ? `цель ${fmt(PG_GOAL)} ₽ к вылету не набирается — не хватает ${fmt(PG_GOAL - total)} ₽` : `✅ цель ${fmt(PG_GOAL)} ₽ берёшь в ${ymName(gm, MON_PREP)}`;
    const costs = P.costsUsd.filter(c => S.optAll || !c.opt);
    const needUsd = costs.reduce((s, c) => s + c.usd, 0), needRub = needUsd * rate + P.costs.reduce((s, c) => s + c.rub, 0);
    $("#mResult").innerHTML = `К вылету <b>${fmt(total)} ₽</b> <span class="muted">≈ ${rate ? fmt(total / rate) : "—"} $ · ${goalTxt}</span>` +
      `<div class="list mcalc">` +
      row("На Bybit сейчас", `${fmt(usd)} $ ≈ ${fmt(usd * rate)} ₽`) +
      moto +
      row(`Откладываешь ${fmt(m)} ₽ (${fmt(salary())} зарплата + ${fmt(extra())} доп.) × ${n} мес${span}`, "+" + fmt(saved) + " ₽") +
      `</div><span class="muted">Нужно на сам старт: ${fmt(needRub)} ₽ (${fmt(needUsd)} $ + расходы в РФ). ${total >= needRub ? "✅ Хватает, сверху остаётся " + fmt(total - needRub) + " ₽" : "Не хватает " + fmt(needRub - total) + " ₽"}</span>`;
    $("#mBar").style.width = Math.max(0, Math.min(100, total / PG_GOAL * 100)) + "%";
    $("#monKpi").innerHTML = [[fmt(piggyRub()) + " ₽", "накоплено сейчас"], [Math.round(Math.max(0, Math.min(100, piggyRub() / PG_GOAL * 100))) + "%", "от цели " + fmt(PG_GOAL) + " ₽"], [fmt(m) + " ₽", "откладываешь в месяц"], [fmt(total) + " ₽", "прогноз к вылету"]].map(([k, l]) => `<div class="stat"><b>${k}</b><span>${l}</span></div>`).join("");
    $("#costList").innerHTML = P.costs.map(c => `<div class="cost"><span>🇷🇺 ${c.n}</span><b>${fmt(c.rub)} ₽</b></div>`).join("") +
      P.costsUsd.map(c => `<div class="cost ${c.opt && !S.optAll ? "off" : ""}"><span>🌍 ${c.n}</span><b>${fmt(c.usd)} $ ≈ ${fmt(c.usd * rate)} ₽</b></div>`).join("");
    $("#costTotal").innerHTML = `Итого: <b>${fmt(needRub)} ₽</b> ${S.optAll ? "(худший сценарий)" : "(работодатель платит визу и перелёт, инструмент даёт)"}`;
    $("#kRub").textContent = fmt(60000 / 12 * rate);
  }
  renderPiggy();

  /* ---------- HERO dashboard ---------- */
  const WDL = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
  function engStreak() {
    let n = 0; const d = new Date(); d.setHours(12);
    const key = x => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
    if (!S.eng[key(d)]) d.setDate(d.getDate() - 1);
    while (S.eng[key(d)] > 0) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function renderHero() { try { renderHeroInner(); const pc = $("#pfCnt"); if (pc) pc.textContent = S.pf.length; } catch (e) { console.error(e); } }
  function renderHeroInner() {
    // closed ring
    PM = planMonths();
    const tgt = (S.target || P.defaultTarget).slice(0, 7), cm = currentMonthId();
    const GR = [["Документы", ["docs"], "#a78bfa"], ["Английский", ["eng"], "#4c8dff"], ["Работа", ["job"], "#f0a93b"], ["Деньги", ["money"], "#3ecf8e"], ["Прочее", ["cert", "body", "life"], "#8892a2"]];
    const items = PM.filter(m => m.id <= tgt).flatMap(m => m.items);
    const cats = GR.map(([n, ks, c]) => { const its = items.filter(it => ks.includes(it.c)); return [n, its.length, its.filter(it => S.tasks[it.id]).length, c]; });
    const tot2 = cats.reduce((s2, c) => s2 + c[1], 0), done = cats.reduce((s2, c) => s2 + c[2], 0);
    const pct = tot2 ? Math.round(done / tot2 * 100) : 0, C = cats.filter(c => c[1]);
    $("#segBox").className = "sg";
    $("#segBox").innerHTML = `<div class="sg-head"><b>${done}</b><span>из ${tot2} задач</span><em>${pct}%</em></div><div class="sg-cells">` +
      C.map(([n, all, dn, col]) => Array.from({ length: all }, (_, i) => `<i style="--c:${col}" class="${i < dn ? "on" : ""}"></i>`).join("")).join("") +
      `</div><div class="sg-leg">` + C.map(([n, all, dn, col]) => `<span><i style="background:${col}"></i>${n} <b>${dn}/${all}</b></span>`).join("") + `</div>`;
    const cur = PM.find(m => m.id === cm); const cs = cur ? monthStats(cur) : { d: 0, n: 0 };
    $("#segPill").textContent = cur ? `${MON_SHORT_FULL(cur)} ${cs.d}/${cs.n}` : "";
    // следующие действия: сначала хвосты прошлых месяцев, потом задачи текущего
    const todo = cur ? [...cur.carry, ...cur.items.filter(it => !S.tasks[it.id])] : [];
    const ymEnd = id => { if (!isYM(id)) return ""; const [y, m] = id.split("-").map(Number); return `до ${new Date(y, m, 0).getDate()} ${MON_GEN[m - 1]}`; };
    const due = cur ? ymEnd(cur.id) : "";
    $("#nextSteps").innerHTML = todo.slice(0, 5).map((it, i) => { const late = !!it.from, pr = late ? ["bad", "Просрочено"] : i < 2 ? ["hi", "Высокий"] : ["mid", "Обычный"];
      return `<label class="step" data-id="${it.id}"><span class="dot"></span><span class="step-t"><b>${esc(it.t)}</b><span class="step-m"><em class="pr ${pr[0]}">${pr[1]}</em><span>${(P.cats[it.c] || P.cats.life).name}</span><span>${late ? "хвост из: " + esc(it.from) : due}</span></span></span></label>`; }).join("") ||
      `<div class="empty">${cur ? "В этом месяце всё закрыто. Можно взять задачу из следующего." : "Задач нет."}</div>`;
    // текущий этап
    const PS = phaseStats(), x = PS.find(p => p.cur) || PS[0], nx = PS[x.i + 1];
    $("#dashStage").innerHTML = `<div class="row between nomt"><span class="eyebrow sm">Текущий этап · ${x.i + 1} из ${PS.length}</span><span class="st-badge ${x.st}">${ST_TXT[x.st]}</span></div>
      <h3>${x.p.title}</h3><p class="muted">${x.p.text}</p>
      <div class="sn-prog"><div class="bar big"><i style="width:${x.pct}%"></i></div><b>${x.pct}%</b></div>
      <div class="sn-meta"><span>${ic("clock")}${esc(x.when)}</span><span>${x.d} из ${x.n} задач</span></div>
      ${cur ? `<div class="sn-next"><small>Главное в этом месяце · ${esc(cur.title)}</small><p>${esc(cur.hero)}</p></div>` : ""}
      ${nx ? `<div class="sn-next dim"><small>Дальше · этап ${nx.i + 1}</small><p>${nx.p.title}: ${nx.p.text}</p></div>` : ""}
      <button class="btn ghost sm" data-tab="plan">Открыть маршрут ${ic("arrow")}</button>`;
    const span = P.months.filter(m => isYM(m.id) && m.id <= tgt).length;
    $("#dPfBar").style.width = Math.min(100, span ? S.pf.length / span * 100 : 0) + "%"; $("#dPfSub").textContent = `из ${span} к вылету`;
  }
  const MON_SHORT_FULL = m => (m.title.split(" ")[0] || "").toLowerCase();
  $("#nextSteps").addEventListener("click", e => {
    const st = e.target.closest(".step"); if (!st) return; e.preventDefault();
    const id = st.dataset.id; S.tasks[id] = true; save(); st.classList.add("gone");
    if (window.FX) { const p = FX.mid($(".dot", st)); FX.sparks(p[0], p[1], 22); FX.play("ok"); }
    setTimeout(() => { renderMonths(); renderHero(); }, 350); toast("Закрыто ✓");
  });

  /* ---------- docs ----------
     Строка: [текст, откуда апостиль или "", нужен ли перевод, старый текст (чтобы галочка осталась)] */
  const DOCS = P.docs;
  const dkey = d => hash(Array.isArray(d) ? (d[3] || d[0]) : d);
  const docItems = () => [...DOCS.filter(d => !S.docRm[dkey(d)]), ...S.docAdd];
  function renderDocs() {
    const list = docItems(); let ap = 0, apD = 0, tr = 0, trD = 0;
    $("#docList").innerHTML = list.map(d => {
      const k = dkey(d), own = !Array.isArray(d), t = own ? d : d[0], st = S.docSt[k] || {}, needA = !own && d[1], needT = !own && d[2];
      if (needA) { ap++; if (st.a) apD++; } if (needT) { tr++; if (st.t) trD++; }
      return `<div class="doc ${S.docs[k] ? "on" : ""}" data-i="${k}"><label class="task ${S.docs[k] ? "on" : ""}"><input type="checkbox"><span class="box"></span><span class="t">${esc(t)}</span><button class="x" data-rm="${k}" aria-label="Убрать">×</button></label>
        ${needA || needT ? `<div class="dst">${needA ? `<button data-st="a" class="${st.a ? "on" : ""}">${st.a ? "✓ " : ""}апостиль</button>` : ""}${needT ? `<button data-st="t" class="${st.t ? "on" : ""}">${st.t ? "✓ " : ""}перевод</button>` : ""}${needA ? `<span>${esc(d[1])}</span>` : ""}</div>` : ""}</div>`;
    }).join("");
    const dn = list.filter(d => S.docs[dkey(d)]).length;
    $("#docCnt").textContent = `${dn} из ${list.length} готово`; $("#docBar").style.width = (list.length ? dn / list.length * 100 : 0) + "%";
    const sum = $("#docSum"); if (sum) sum.innerHTML = `<div class="kpi"><div class="k">${trD}/${tr}</div><div class="t">переводов готово</div></div><div class="kpi"><div class="k">${apD}/${ap}</div><div class="t">апостилей готово</div></div><div class="kpi"><div class="k">${fmt(ap * 2500)} ₽</div><div class="t">пошлина за апостили</div></div>`;
  }
  $("#docList").addEventListener("click", e => {
    const rm = e.target.closest("[data-rm]"), row = e.target.closest(".doc"); if (!row) return; const k = row.dataset.i;
    if (rm) { e.preventDefault(); const i = S.docAdd.findIndex(d => hash(d) === k); if (i >= 0) S.docAdd.splice(i, 1); else S.docRm[k] = 1; delete S.docs[k]; delete S.docSt[k]; save(); renderDocs(); toast("Убрал из списка"); return; }
    const sb = e.target.closest("[data-st]");
    if (sb) { const o = S.docSt[k] = S.docSt[k] || {}; o[sb.dataset.st] = o[sb.dataset.st] ? 0 : 1; save(); renderDocs(); if (window.FX) FX.play(o[sb.dataset.st] ? "ok" : "off"); return; }
    if (!e.target.closest(".task")) return; e.preventDefault(); S.docs[k] = !S.docs[k]; save(); renderDocs();
    if (window.FX) { if (S.docs[k]) { const el = $$("#docList .doc").find(x => x.dataset.i === k); if (el) { const p = FX.mid($(".box", el)); FX.sparks(p[0], p[1], 20); } FX.play("ok"); } else FX.play("off"); }
  });
  $("#addDoc").addEventListener("click", () => { const v = $("#newDoc").value.trim(); if (!v) return; if (docItems().some(d => (Array.isArray(d) ? d[0] : d) === v)) { toast("Уже есть"); return; } S.docAdd.push(v); $("#newDoc").value = ""; save(); renderDocs(); });

  /* ---------- страны ---------- */
  function renderWorld() {
    const W = P.world; if (!W) return;
    $("#verdict").innerHTML = `<h3>${esc(W.verdict.h)}</h3>${W.verdict.p.map(t => `<p>${t}</p>`).join("")}`;
    const fact = (c, k) => { const f = c.facts.find(x => x[0] === k); return f ? f[1] : ""; }, mx = Math.max(...W.main.map(c => c.cmp.usd[1]));
    const SPD = [["ok", "Быстрый вход"], ["w", "Средний"], ["bad", "Долгий"]];
    $("#countries").innerHTML = W.main.map((c, i) => { const m = c.cmp, sp = SPD[m.speed - 1];
      const rowc = (k, v, cl) => `<div class="cmp-r ${cl || ""}"><small>${k}</small><span>${v}</span></div>`;
      return `<article class="cc">
      <header class="cc-h"><span class="cc-f">${c.flag}</span><div><h3>${esc(c.name)}</h3><p>${esc(c.route)}</p></div><span class="st-badge ${sp[0] === "ok" ? "done" : sp[0] === "w" ? "doing" : "late"}">${sp[1]}</span></header>
      <div class="cc-pay"><small>Зарплата механика</small><b>≈ ${m.usd[0]}–${m.usd[1]} тыс. $ в год</b><div class="bar big"><i style="margin-left:${m.usd[0] / mx * 100}%;width:${(m.usd[1] - m.usd[0]) / mx * 100}%"></i></div><span>${esc(c.pay)}</span></div>
      <div class="cmp">${rowc("Опыт", m.exp)}${rowc("Английский", fact(c, "Английский"))}${rowc("Рабочая виза", esc(c.route))}${rowc("Сложность входа", `<span class="meter s${m.speed}"><i></i><i></i><i></i></span>${m.hard}`)}${rowc("ПМЖ потом", m.pr)}</div>
      <button class="cc-more" aria-expanded="false">Сроки, шаги и подводные камни ${ic("chev")}</button>
      <div class="cc-b"><div class="cc-facts">${c.facts.map(([k, v, cl]) => `<div class="${cl || ""}"><small>${esc(k)}</small><b>${v}</b></div>`).join("")}</div>
      <h4>Шаги</h4><ol class="steps">${c.steps.map(t => `<li>${t}</li>`).join("")}</ol>
      ${c.warn ? `<p class="cc-w">${c.warn}</p>` : ""}</div></article>`; }).join("");
    const rate = (typeof rateUsd === "function" && rateUsd()) || 80, kk = v => Array.isArray(v) ? v[0] + "–" + v[1] : v, mid = v => Array.isArray(v) ? (v[0] + v[1]) / 2 : v;
    const rub = v => { const f = x => Math.round(x * 1000 / 12 * rate / 10000) * 10; return Array.isArray(v) ? f(v[0]) + "–" + f(v[1]) : f(v); };
    $("#payList").innerHTML = W.pay.slice().sort((a, b) => mid(b[2]) - mid(a[2])).map(o => `<div class="oth pay ${o[4]}${o[5] ? " main" : ""}"><b>${o[0]}</b>` +
      (o[2] ? `<div class="pay-n"><strong>≈ ${kk(o[2])} тыс. $</strong><small>в год</small></div><span class="pay-l">${esc(o[1])} · ≈ ${rub(o[2])} тыс. ₽ в месяц</span>` : `<span class="pay-l">Надёжных цифр нет</span>`) +
      `<em>${esc(o[3])}</em></div>`).join("");
    const D = W.degree; $("#degree").innerHTML = `<h3>${esc(D.h)}</h3>${D.p.map(t => `<p>${t}</p>`).join("")}<p class="cc-w">${esc(D.todo)}</p>`;
    $("#srcNote").textContent = W.note;
  }
  $("#countries").addEventListener("click", e => { const h = e.target.closest(".cc-more"); if (h) { const on = h.parentElement.classList.toggle("open"); h.setAttribute("aria-expanded", on); } });

  /* ---------- портфолио: тексты в S.pf, фото в IndexedDB ---------- */
  const PF = {
    db: null,
    open() { return this.db || (this.db = new Promise((res, rej) => { const r = indexedDB.open("oz-portfolio", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
    async tx(mode, fn) { const late = new Promise((_, rej) => setTimeout(() => rej(new Error("хранилище фото не отвечает")), 4000));   // без этого вкладка зависала бы, если хранилище молчит
      const db = await Promise.race([this.open(), late]); return new Promise((res, rej) => { const t = db.transaction("p", mode), rq = fn(t.objectStore("p")); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); },
    all() { return this.tx("readonly", st => st.getAll()).catch(() => []); },
    put(o) { return this.tx("readwrite", st => st.put(o)); },
    del(id) { return this.tx("readwrite", st => st.delete(id)); }
  };
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return await new Promise(res => c.toBlob(res, "image/jpeg", .85));
    } finally { URL.revokeObjectURL(url); }
  }
  const PHRASES = ["Isolated and tagged out the machine.", "Diagnosed the fault using ", "Stripped and inspected ", "Removed and installed ", "Replaced seals and bearings.", "Pressure-tested the hydraulic circuit.", "Torqued to OEM specification.", "Carried out a full PM service.", "Test-ran the machine under load.", "Returned to service on time."];
  const ymNow = () => todayISO().slice(0, 7), pfMonthName = ym => { const [y, m] = ym.split("-"); return MONTHS_RU[+m - 1] + " " + y; };
  let pfCur = null, pfUrls = [], pfFocus = null;
  const pfNew = () => ({ id: "j" + Date.now().toString(36), isNew: true, ym: ymNow(), mach: "", title: "", prob: "", did: "", res: "" });
  function pfSync() {   /* задача «работа месяца» в плане закрывается сама */
    P.months.forEach(m => { if (!isYM(m.id)) return; const id = m.id + ":pf", has = S.pf.some(j => j.ym === m.id); if (has) S.tasks[id] = true; else if (S.tasks[id]) delete S.tasks[id]; });
  }
  function pfFill() {
    const j = pfCur; $("#pfYm").value = j.ym; $("#pfMach").value = j.mach; $("#pfTitle").value = j.title; $("#pfProb").value = j.prob; $("#pfDid").value = j.did; $("#pfRes").value = j.res;
    $("#pfFormH").textContent = j.isNew ? "Новая работа" : "Правка: " + (j.title || "без названия"); $("#pfCancel").hidden = !!j.isNew && !j.touched;
  }
  async function renderPf() {
    if (!pfCur) pfCur = pfNew();
    const url = p => { const u = URL.createObjectURL(p.blob); pfUrls.push(u); return u; };
    const of = id => all.filter(p => p.job === id).sort((a, b) => a.id - b.id);
    const cm = ymNow(), has = S.pf.filter(j => j.ym === cm).length;
    const span = P.months.filter(m => isYM(m.id) && m.id <= (S.target || P.defaultTarget).slice(0, 7));
    $("#pfMonth").innerHTML = `<div class="row between nomt"><h3 class="nomb">${pfMonthName(cm)}</h3><span class="tagp ${has ? "ok" : "no"}">${has ? "работа месяца есть ✓" : "работы месяца ещё нет"}</span></div>
      <div class="pf-dots">${span.map(m => { const n = S.pf.filter(j => j.ym === m.id).length; return `<div class="${n ? "on" : ""} ${m.id === cm ? "cur" : ""} ${m.id < cm && !n ? "miss" : ""}"><i>${n || ""}</i><span>${m.title.slice(0, 3)}</span></div>`; }).join("")}</div>
      <p class="note">Всего работ: ${S.pf.length}. Цель к вылету — ${span.length}, по одной в месяц.</p>`;
    const all = await PF.all(); pfUrls.forEach(u => URL.revokeObjectURL(u)); pfUrls = [];   // карточка месяца уже на экране, фото догружаются
    const cur = of(pfCur.id);
    $("#pfThumbs").innerHTML = cur.map(p => `<div class="pf-th"><img src="${url(p)}" alt="" data-full="${p.id}"><button data-ph="${p.id}" aria-label="Убрать фото">×</button></div>`).join("");
    $("#pfPhN").textContent = cur.length ? "фото: " + cur.length : "пока без фото";
    $("#pfPhr").innerHTML = PHRASES.map((t, i) => `<button data-phr="${i}">${esc(t.trim())}</button>`).join("");
    const jobs = S.pf.slice().sort((a, b) => b.ym.localeCompare(a.ym) || b.id.localeCompare(a.id));
    $("#pfList").innerHTML = jobs.map(j => `<article class="card pf" data-j="${j.id}"><div class="pf-ym">${pfMonthName(j.ym)}${j.mach ? " · " + esc(j.mach) : ""}</div><h3>${esc(j.title || "Без названия")}</h3>
      ${of(j.id).length ? `<div class="pf-strip">${of(j.id).map(p => `<img src="${url(p)}" alt="" data-full="${p.id}" loading="lazy">`).join("")}</div>` : `<p class="muted small">Фото нет — добавь через «Править».</p>`}
      ${j.prob ? `<p><b>Problem.</b> ${esc(j.prob)}</p>` : ""}${j.did ? `<p><b>What I did.</b> ${esc(j.did)}</p>` : ""}${j.res ? `<p><b>Result.</b> ${esc(j.res)}</p>` : ""}
      <div class="row"><button class="pill" data-pfa="copy">Скопировать текст</button><button class="pill ghost" data-pfa="edit">Править</button><button class="pill ghost" data-pfa="del">Удалить</button></div></article>`).join("") ||
      `<p class="muted" style="padding:6px 4px 18px">Пока пусто. Первая работа — та, которой гордишься: замена двигателя на A35, диагностика L550, ЭКГ.</p>`;
    $("#pfPdf").hidden = !S.pf.length;
  }
  const pfText = j => [j.title, j.mach ? "Machine: " + j.mach : "", "", j.prob ? "Problem: " + j.prob : "", j.did ? "What I did: " + j.did : "", j.res ? "Result: " + j.res : ""].filter((x, i) => x || i === 2).join("\n").trim();
  function pfRead() { const j = pfCur; j.ym = $("#pfYm").value || ymNow(); j.mach = $("#pfMach").value.trim(); j.title = $("#pfTitle").value.trim(); j.prob = $("#pfProb").value.trim(); j.did = $("#pfDid").value.trim(); j.res = $("#pfRes").value.trim(); }
  $("#pfFormCard").addEventListener("focusin", e => { if (e.target.matches("textarea,input[id^=pf]:not([type=month]):not([type=file])")) pfFocus = e.target; });
  $("#pfPhr").addEventListener("click", e => { const b = e.target.closest("[data-phr]"); if (!b) return; const f = pfFocus && pfFocus.tagName === "TEXTAREA" ? pfFocus : $("#pfDid"), t = PHRASES[+b.dataset.phr]; f.value = (f.value && !/\s$/.test(f.value) ? f.value + " " : f.value) + t; f.focus(); });
  $("#pfFile").addEventListener("change", async e => {
    const fs = [...(e.target.files || [])]; e.target.value = ""; if (!fs.length) return; let n = 0;
    for (const f of fs) { try { const blob = await shrink(f); await PF.put({ id: Date.now() + n, job: pfCur.id, blob }); n++; } catch (x) {} }
    pfRead(); pfCur.touched = true; toast(n ? "Фото добавлено: " + n : "Фото не сохранилось, попробуй ещё раз"); await renderPf(); pfFill();
  });
  $("#pfThumbs").addEventListener("click", async e => { const b = e.target.closest("[data-ph]"); if (!b) return; try { await PF.del(+b.dataset.ph); } catch (x) {} pfRead(); await renderPf(); pfFill(); });
  $("#pfSave").addEventListener("click", async () => {
    pfRead(); const j = pfCur;
    if (!j.title) { toast("Впиши заголовок работы"); $("#pfTitle").focus(); return; }
    if (!j.did) { toast("Опиши, что сделал, хотя бы парой фраз"); $("#pfDid").focus(); return; }
    const rec = { id: j.id, ym: j.ym, mach: j.mach, title: j.title, prob: j.prob, did: j.did, res: j.res }, i = S.pf.findIndex(x => x.id === j.id);
    if (i >= 0) S.pf[i] = rec; else S.pf.push(rec);
    pfSync(); save(); pfCur = pfNew(); await renderPf(); pfFill(); renderMonths(); renderHero();
    toast("Работа в портфолио ✓"); if (window.FX) { FX.play("stamp"); const el = $(`#pfList [data-j="${rec.id}"]`); if (el) { const p = FX.mid(el); FX.sparks(p[0], p[1] - 40, 46, 6.283); } }
  });
  $("#pfCancel").addEventListener("click", async () => { if (pfCur.isNew) { const all = await PF.all(); for (const p of all) if (p.job === pfCur.id) await PF.del(p.id); } pfCur = pfNew(); await renderPf(); pfFill(); });
  let pfDelArm = null;
  $("#pfList").addEventListener("click", async e => {
    const im = e.target.closest("img[data-full]"); if (im) { $("#pfViewImg").src = im.src; $("#pfView").showModal(); return; }
    const b = e.target.closest("[data-pfa]"); if (!b) return; const id = b.closest("[data-j]").dataset.j, j = S.pf.find(x => x.id === id); if (!j) return;
    if (b.dataset.pfa === "copy") copy(pfText(j));
    if (b.dataset.pfa === "edit") { pfCur = Object.assign({}, j); await renderPf(); pfFill(); $("#pfFormCard").scrollIntoView({ behavior: "smooth", block: "start" }); }
    if (b.dataset.pfa === "del") {
      if (pfDelArm !== id) { pfDelArm = id; b.textContent = "Точно удалить? Вернуть нельзя"; b.classList.add("danger"); setTimeout(() => { if (pfDelArm === id) { pfDelArm = null; b.textContent = "Удалить"; b.classList.remove("danger"); } }, 4000); return; }
      pfDelArm = null; S.pf = S.pf.filter(x => x.id !== id); const all = await PF.all(); for (const p of all) if (p.job === id) await PF.del(p.id);
      if (pfCur && pfCur.id === id) pfCur = pfNew(); pfSync(); save(); await renderPf(); pfFill(); renderMonths(); renderHero(); toast("Удалил");
    }
  });
  $("#pfThumbs").addEventListener("click", e => { const im = e.target.closest("img[data-full]"); if (im) { $("#pfViewImg").src = im.src; $("#pfView").showModal(); } });
  $("#pfViewX").addEventListener("click", () => $("#pfView").close());
  $("#pfView").addEventListener("click", e => { if (e.target.id === "pfView") e.target.close(); });
  $("#pfPdf").addEventListener("click", async () => {
    const all = await PF.all(), urls = [], url = p => { const u = URL.createObjectURL(p.blob); urls.push(u); return u; };
    const jobs = S.pf.slice().sort((a, b) => b.ym.localeCompare(a.ym));
    $("#pfPrint").innerHTML = `<h1>Work Portfolio — Heavy Equipment Mechanic</h1>` + jobs.map(j => `<section><h2>${esc(j.title)}</h2><p class="m">${esc(j.mach)}${j.mach ? " · " : ""}${j.ym}</p>
      <div class="ph">${all.filter(p => p.job === j.id).map(p => `<img src="${url(p)}" alt="">`).join("")}</div>
      ${j.prob ? `<p><b>Problem.</b> ${esc(j.prob)}</p>` : ""}${j.did ? `<p><b>What I did.</b> ${esc(j.did)}</p>` : ""}${j.res ? `<p><b>Result.</b> ${esc(j.res)}</p>` : ""}</section>`).join("");
    const imgs = $$("#pfPrint img"); await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    toast("В окне печати выбери «Сохранить в PDF» или «Поделиться»"); setTimeout(() => { window.print(); setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 60000); }, 300);
  });

  /* ---------- interview ---------- */
  let qF = "all", qOpen = {};
  function renderQ() {
    let g = "", h = "";
    const groups = [...new Set(P.interview.map(q => q.g))], ready = P.interview.filter(q => S.q[hash(q.q)]).length;
    $("#qCnt").textContent = `готов к ${ready} из ${P.interview.length}`; $("#qBar").style.width = (ready / P.interview.length * 100) + "%";
    $("#qF").innerHTML = [["all", "Все"], ["todo", "Не готов"], ...groups.map(x => [x, x])].map(([k, n]) => `<button data-f="${esc(k)}" class="${qF === k ? "on" : ""}">${esc(n)}</button>`).join("");
    P.interview.forEach((q, i) => {
      const qk = hash(q.q);
      if (qF !== "all" && !(qF === "todo" ? !S.q[qk] : q.g === qF)) return;
      if (q.g !== g) { g = q.g; h += `<div class="qgroup">${g}</div>`; }
      h += `<div class="q ${S.q[qk] ? "ok" : ""} ${qOpen[qk] ? "open" : ""}" data-i="${qk}"><div class="qh"><div class="qt">${q.q}</div><button class="ready">${S.q[qk] ? "готов ✓" : "готов?"}</button></div><div class="qa">${q.h}</div></div>`;
    });
    $("#qList").innerHTML = h || `<div class="empty">Здесь пусто: все вопросы этой группы отмечены готовыми.</div>`;
  }
  $("#qF").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; qF = b.dataset.f; renderQ(); });
  $("#qRnd").addEventListener("click", () => {
    const pool = P.interview.filter(q => !S.q[hash(q.q)]); if (!pool.length) { toast("Все вопросы отмечены готовыми"); return; }
    const q = pool[Math.floor(Math.random() * pool.length)], k = hash(q.q); qF = "all"; qOpen = {}; renderQ();
    const el = $$("#qList .q").find(x => x.dataset.i === k); if (el) { el.classList.add("pick"); el.scrollIntoView({ behavior: "smooth", block: "center" }); toast("Ответь вслух, потом открой подсказку"); }
  });
  $("#qList").addEventListener("click", e => {
    const q = e.target.closest(".q"); if (!q) return; const i = q.dataset.i;
    if (e.target.closest(".ready")) { S.q[i] = !S.q[i]; save(); renderQ(); if (window.FX) FX.play(S.q[i] ? "ok" : "off"); return; }
    qOpen[i] = !q.classList.contains("open"); q.classList.toggle("open", qOpen[i]);
  });

  /* ---------- glossary ---------- */
  /* слова в данных идут блоками по темам; категория — это место слова в списке */
  const WCATS = [[0, "Техника"], [8, "Силовая линия"], [16, "Гидравлика"], [26, "Двигатель"], [37, "Электрика"], [45, "Ходовая и навесное"], [51, "Обслуживание"], [57, "Допуски"], [62, "Вахта и люди"], [68, "Безопасность"]];
  const wCat = i => { let c = 0; WCATS.forEach(([from], k) => { if (i >= from) c = k; }); return c; };
  let wC = "all", wF = "all";
  function renderWords() {
    const f = ($("#wSearch").value || "").toLowerCase(), on = en => !!S.words[hash(en)];
    $("#wCats").innerHTML = [["all", "Все темы"], ...WCATS.map((c, k) => [String(k), c[1]])].map(([k, n]) => `<button data-c="${k}" class="${wC === k ? "on" : ""}">${n}</button>`).join("");
    const n = P.glossary.filter(([, en]) => on(en)).length;
    $("#wFlt").innerHTML = [["all", "Все", P.glossary.length], ["todo", "Учу", P.glossary.length - n], ["done", "Выучено", n]].map(([k, t, c]) => `<button data-f="${k}" class="${wF === k ? "on" : ""}">${t}<b>${c}</b></button>`).join("");
    $("#wList").innerHTML = P.glossary.map(([ru, en], i) => ((!f || (ru + en).toLowerCase().includes(f)) && (wC === "all" || wCat(i) === +wC) && (wF === "all" || (wF === "done") === on(en))) ?
      `<div class="w ${on(en) ? "on" : ""}" data-i="${hash(en)}"><span class="en">${en}</span><span class="ru">${ru}</span><small>${WCATS[wCat(i)][1]}</small></div>` : "").join("") || `<div class="empty">Ничего не нашлось. Попробуй другое слово или сбрось фильтры.</div>`;
    $("#wCount").textContent = `Выучено ${n} из ${P.glossary.length}`; $("#wBar").style.width = (n / P.glossary.length * 100) + "%";
  }
  $("#wSearch").addEventListener("input", renderWords);
  $("#wCats").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; wC = b.dataset.c; renderWords(); });
  $("#wFlt").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; wF = b.dataset.f; renderWords(); });
  $("#wList").addEventListener("click", e => { const w = e.target.closest(".w"); if (!w) return; const i = w.dataset.i; S.words[i] = !S.words[i]; save(); renderWords(); if (window.FX) FX.play(S.words[i] ? "ok" : "off"); });

  /* ---------- copy ---------- */
  $$(".copy").forEach(b => b.addEventListener("click", () => copy($("#" + b.dataset.copy).textContent)));
  function copy(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Скопировано ✓"), () => { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); toast("Скопировано ✓"); }); }

  /* ---------- backup ---------- */
  const dlg = $("#backup");
  const toURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
  const fromURL = u => { const i = u.indexOf(","), bin = atob(u.slice(i + 1)), a = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); return new Blob([a], { type: "image/jpeg" }); };
  let bkReady = null;   /* файл готовим заранее: «Поделиться» на айфоне срабатывает только сразу по нажатию */
  async function buildBackup() {
    const ph = await PF.all(), photos = []; for (const p of ph) { try { photos.push({ id: p.id, job: p.job, u: await toURL(p.blob) }); } catch (e) {} }
    return { file: new File([JSON.stringify({ app: "go-global", v: 1, made: todayISO(), data: S, photos })], `go-global-kopiya-${todayISO()}.txt`, { type: "text/plain" }), photos: photos.length };
  }
  $("#backupBtn").addEventListener("click", () => {
    $("#backupTxt").value = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); dlg.showModal();
    const b = $("#bFile"); b.disabled = true; b.textContent = "Готовлю файл…"; bkReady = null;
    buildBackup().then(r => { bkReady = r; b.disabled = false; b.textContent = "Сохранить файлом"; }, () => { b.textContent = "Файл не собрался"; });
  });
  $("#bFile").addEventListener("click", () => {
    if (!bkReady) return; const { file, photos } = bkReady, done = () => toast(`Копия сохранена${photos ? ", фото в ней: " + photos : ""}`);
    const dl = () => { const a = document.createElement("a"), u = URL.createObjectURL(file); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); done(); };
    let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
    if (can) navigator.share({ files: [file] }).then(done, e => { if (!e || e.name !== "AbortError") dl(); }); else dl();
  });
  const fromCode = t => { try { const o = JSON.parse(decodeURIComponent(escape(atob(String(t).replace(/\s+/g, ""))))); return o && typeof o === "object" && o.tasks ? o : null; } catch (e) { return null; } };
  async function adopt(o, photos) {
    let np = 0; for (const p of photos || []) { try { await PF.put({ id: p.id, job: p.job, blob: fromURL(p.u) }); np++; } catch (e) {} }
    noSave = true; clearTimeout(saveT); localStorage.setItem(KEY, JSON.stringify(o));
    let kept = false; try { kept = localStorage.getItem(KEY) === JSON.stringify(o); } catch (e) {}
    if (!kept) { noSave = false; toast("Не сохранилось: открой сайт не в приватном режиме"); return; }
    toast("Загружено ✓" + (np ? " Фото: " + np : "")); setTimeout(() => location.reload(), 700);
  }
  $("#bPick").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    let txt = ""; try { txt = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result || "")); r.onerror = rej; r.readAsText(f); }); } catch (x) { toast("Не смог прочитать файл"); return; }
    let o = null, photos = [];
    try { const j = JSON.parse(txt); if (j && j.app === "go-global" && j.data && j.data.tasks) { o = j.data; photos = Array.isArray(j.photos) ? j.photos : []; } else if (j && j.tasks && j.plan) o = j; } catch (x) {}
    if (!o) o = fromCode(txt);
    if (!o) { toast("Это не файл копии этого сайта"); return; }
    adopt(o, photos);
  });
  $("#bClose").addEventListener("click", () => dlg.close());
  $("#bCopy").addEventListener("click", () => copy($("#backupTxt").value));
  $("#bLoad").addEventListener("click", () => { const o = fromCode($("#backupTxt").value); if (!o) { toast("Код не подошёл: скопируй его целиком"); return; } adopt(o, []); });

  /* ---------- init ---------- */
  renderFilters(); renderMonths(); updDays(); renderExp(); renderEng(); renderTests();
  renderCRM(); renderMoney(); renderDocs(); renderQ(); renderWords(); renderHero(); cbrRate(); renderWorld();
  pfSync(); pfCur = pfNew(); pfFill(); renderPf().then(pfFill);
  try { const t0 = sessionStorage.getItem("gg-tab"); if (t0 && t0 !== "home") showTab(t0, true); } catch (e) {}
  (function motion() {
    try {
      if (!Element.prototype.animate) return;
      const all = q => Array.prototype.slice.call(document.querySelectorAll(q));
      all("#daysLeft").forEach(b => {   // цифры набегают как на счётчике
        const end = +b.dataset.n, cells = b.children; if (!(end >= 2) || !cells.length) return;
        const len = cells.length, t0 = performance.now();
        const step = t => { if (+b.dataset.n !== end || b.children.length !== len) return; const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3), v = String(Math.round(end * e)).padStart(len, "0"); for (let i = 0; i < len; i++) b.children[i].textContent = v[i]; if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
      if (!("IntersectionObserver" in window)) return;
      const io = new IntersectionObserver(es => es.forEach(en => {
        if (!en.isIntersecting) return; io.unobserve(en.target);
        en.target.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.7,.2,1)" });
      }), { rootMargin: "0px 0px -8% 0px" });
      const vh = innerHeight;
      all(".tab .card, .month").forEach(el => { const r = el.getBoundingClientRect(); if (r.top > vh || r.height === 0) io.observe(el); });
    } catch (e) {}
  })();

  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
