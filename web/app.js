"use strict";
const $ = (id) => document.getElementById(id);
const E = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icons = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  offices:
    '<rect x="5" y="3" width="11" height="18" rx="1"/><path d="M2 21h20M16 10h4v11M9 7h3M9 11h3M9 15h3M10 18v3"/>',
  alert:
    '<path d="M10.2 4.3 2.5 18a2 2 0 0 0 1.8 3h15.4a2 2 0 0 0 1.8-3L13.8 4.3a2.1 2.1 0 0 0-3.6 0Z"/><path d="M12 10v4m0 3v.1"/>',
  pencil:
    '<path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M9 15l1-4 8-8a2.2 2.2 0 0 1 3 3l-8 8-4 1Z"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3C6 8 6 16 12 21 18 16 18 8 12 3Z"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  up: '<path d="M12 21V4m6 6-6-6-6 6"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
  board:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16M6 8v4M12 8v7M18 8v2"/>',
  box: '<path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9M3 4h18v5H3zM10 13h4"/>',
  tick: '<path d="m5 12 4 4L19 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.3.8-1.5 1-1.5 2.5m0 3h.01"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  upload: '<path d="M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5"/>',
  download: '<path d="M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  filter:
    '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  spark:
    '<path d="m10 4 2.2 6L18 12l-5.8 2L10 20l-2-6-6-2 6-2zM19 2v6m-3-3h6m-2 11v4m-2-2h4"/>',
  mail: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  note: '<path d="M14 3H4v18h16V9zM14 3v6h6M8 13h8M8 17h6"/>',
  link: '<path d="m9 15 6-6m-5-3 2-2a5.7 5.7 0 0 1 8 8l-3 3m-3 3-2 2a5.7 5.7 0 1 1-8-8l3-3"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6m4-6v6"/>',
  cross: '<path d="M6 6l12 12M6 18 18 6"/>',
  file: '<path d="M9 5V3h11v14h-2M4 7h11v14H4z"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7 5l9 5"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
  sort: '<path d="M12 3v17m-6-6 6 6 6-6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
};
const icon = (id, n = 18) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`;
const country = {
  US: "アメリカ",
  DK: "デンマーク",
  SG: "シンガポール",
  AU: "オーストラリア",
  GB: "イギリス",
  CA: "カナダ",
  DE: "ドイツ",
  ES: "スペイン",
  FR: "フランス",
  NZ: "ニュージーランド",
};
const channel = {
  wholesale: "卸売・輸入",
  retail: "小売",
  hospitality: "ホテル・飲食",
  other: "その他",
};
const states = {
  new: "未対応",
  draft: "下書き",
  approved: "承認済み",
  hold: "保留",
};
const sizeMax = [30, 25, 15, 10, 20];
const flags = {
  US: '<path stroke="#c44" stroke-width="1.4" d="M0 .7h24M0 3.4h24M0 6h24M0 8.7h24M0 11.4h24M0 14.5h24"/><path fill="#224373" d="M0 0h11v9H0z"/><path stroke="white" stroke-dasharray="1 1.5" d="M1 2h9M1 4h9M1 6h9"/>',
  SG: '<path fill="#ee3745" d="M0 0h24v8H0z"/><circle cx="5" cy="4" r="3"/><circle cx="6" cy="3.7" r="2.4" fill="#ee3745"/>',
  DK: '<path fill="#c92542" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="2" d="M8 0v16M0 8h24"/>',
  FR: '<path fill="#194894" d="M0 0h8v16H0z"/><path fill="#e74044" d="M16 0h8v16h-8z"/>',
  DE: '<path fill="#222" d="M0 0h24v6H0z"/><path fill="#e34b34" d="M0 5h24v6H0z"/><path fill="#fbc031" d="M0 11h24v5H0z"/>',
  ES: '<path fill="#c22" d="M0 0h24v16H0z"/><path fill="#f7c235" d="M0 4h24v8H0z"/>',
  CA: '<path fill="#e33" d="M0 0h6v16H0zM18 0h6v16h-6zM12 2l2 4 2-1-1 5-3 3-3-3-1-5 2 1z"/>',
};
flags.GB =
  '<path fill="#25477d" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3" d="M0 0l24 16M0 16 24 0"/><path stroke="#c33" d="M0 0l24 16M0 16 24 0"/><path stroke="#fff" stroke-width="5" d="M12 0v16M0 8h24"/><path stroke="#c33" stroke-width="3" d="M12 0v16M0 8h24"/>';
flags.AU = flags.NZ =
  '<path fill="#213b78" d="M0 0h24v16H0z"/><g transform="scale(.5)">' +
  flags.GB +
  '</g><path d="M5 10h2v2H5zM16 6h1v1h-1zM20 9h1v1h-1zM18 12h1v1h-1zM19 4h1v1h-1z"/>';
const flag = (c) =>
  (flags[c]
    ? `<svg class="flag" viewBox="0 0 24 16" fill="white" aria-hidden="true"><rect width="24" height="16"/>${flags[c]}</svg>`
    : "") + E(country[c] || c);
const marks = [
  '<path d="M4 32 19 5l5 9-10 18zm15 0 7-13 8 13z"/>',
  '<path d="M5 33V7l10 10V7l10 10V7l9 9v17L24 23v10L14 23v10z"/>',
  '<path d="M8 6h6v28H8zm8 13L26 6h8L23 19l11 15h-8z"/>',
  '<circle cx="14" cy="22" r="8"/><circle cx="27" cy="24" r="7"/><path d="M14 14Q18 2 30 7Q27 15 14 14"/>',
  '<path d="M8 32V7h24v6H15v6h12v6H15v7z"/>',
  '<path d="M3 18Q9 7 20 14T37 12V5H3zm0 9Q9 16 20 23T37 21v7Q27 36 20 30T3 34z"/>',
  '<path d="M4 31V9h6l10 13L30 9h6v22h-6V19L20 32 10 19v12z"/>',
  '<circle cx="20" cy="20" r="12"/><path stroke="currentColor" stroke-width="3" d="M20 0v4M20 36v4M0 20h4m32 0h4"/>',
];
function logo(l, big = false) {
  const k = l.id - 1,
    palette = [
      "#224c79",
      "#6c6f59",
      "#1a7369",
      "#b74e48",
      "#916841",
      "#256699",
      "#4b6042",
      "#bc6731",
      "#55558b",
      "#265c57",
      "#836373",
      "#905437",
    ];
  const bg = palette[k % palette.length];
  if (k >= marks.length) {
    const initials = l.info.company
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => Array.from(w)[0])
      .join("");
    return `<span class="logo monogram ${big ? "big" : ""}" aria-hidden="true" style="background:${bg}">${E(initials.toUpperCase())}</span>`;
  }
  return `<span class="logo ${big ? "big" : ""}" style="background:${bg};color:white"><svg viewBox="0 0 40 40" fill="currentColor">${marks[k % marks.length]}</svg></span>`;
}
let view,
  selected = 0,
  screen = "home",
  tab = "analysis",
  search = "",
  region = "",
  filter = "",
  reverse = false,
  style = "catalog",
  sequence = [],
  inspecting = false,
  listScroll = 0,
  toastTimer,
  mutating = false;
const offline = !!window.MINATO_WASM;
const current = () => view.leads.find((l) => l.id === selected);
const approved = () => view.leads.filter((l) => l.work.status === "approved");
function notify(text) {
  clearTimeout(toastTimer);
  $("toast").textContent = text;
  $("toast").classList.add("show");
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 4000);
}
let wasm, storage, memoryState;
const storeKey = "minato-local-v1";
// Re-read the latest document inside the lock. Rust checks request.revision
// against this snapshot, including for read-only exports from a stale tab.
function runOffline(request) {
  const state = storage ? JSON.parse(storage.getItem(storeKey)) : memoryState;
  const bytes = new TextEncoder().encode(JSON.stringify({ state, request }));
  const ptr = wasm.input(bytes.length);
  new Uint8Array(wasm.memory.buffer, ptr, bytes.length).set(bytes);
  const len = wasm.run();
  const res = JSON.parse(
    new TextDecoder().decode(
      new Uint8Array(wasm.memory.buffer, wasm.output(), len),
    ),
  );
  if (res.state && request && res.state.revision !== request.revision) {
    if (storage) {
      try {
        storage.setItem(storeKey, JSON.stringify(res.state));
      } catch {
        throw Error(
          "保存できません。ブラウザの空き容量や設定を確認してください",
        );
      }
    } else {
      memoryState = res.state;
    }
  }
  return res;
}
async function api(request, cloud = false) {
  let res;
  if (offline) {
    if (!wasm) {
      const binary = Uint8Array.from(atob(window.MINATO_WASM), (c) =>
        c.charCodeAt(0),
      );
      wasm = (await WebAssembly.instantiate(binary)).instance.exports;
      try {
        storage = window.localStorage;
        storage.getItem(storeKey);
      } catch {
        storage = null;
        notify("このブラウザでは、タブを閉じるとデータが消えます");
      }
    }
    res =
      storage && navigator.locks
        ? await navigator.locks.request(storeKey, () => runOffline(request))
        : runOffline(request);
  } else {
    const response = await fetch(
      request ? "/api/action" : "/api/workspace",
      request
        ? {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(cloud ? { "x-minato-model": "cloud" } : {}),
            },
            body: JSON.stringify(request),
          }
        : {},
    );
    try {
      res = await response.json();
    } catch {
      throw Error("データの形式または容量を確認してください");
    }
  }
  if (res.error) throw Error(res.error);
  view = res.view;
  return res.message;
}
async function act(action, args = {}, cloud = false) {
  if (mutating) return;
  mutating = true;
  document.body.classList.add("busy");
  try {
    let msg = await api({ action, revision: view.revision, ...args }, cloud);
    if (action === "print") {
      printLead(view.leads.find((lead) => lead.id === args.id));
      return;
    }
    if (action === "export") {
      download("minato-" + view.product + ".csv", msg);
      return;
    }
    $("modal").close();
    if (["reset", "product", "import"].includes(action)) {
      resetList();
      if (action === "import" && !msg.startsWith("0 ")) {
        selected = Math.max(...view.leads.map((l) => l.id));
        inspecting = matchMedia("(max-width: 939px)").matches;
        listScroll = 0;
      }
    }
    if (inspecting && action !== "note") window.scrollTo(0, 0);
    if (action === "draft" || action === "save") {
      tab = "mail";
      filter = "";
    }
    if (["hold", "restore", "approve"].includes(action)) {
      tab = "analysis";
      filter = "";
      if (screen === "ready" && action === "hold") screen = "home";
    }
    if (["save", "draft"].includes(action) && screen === "ready")
      screen = "home";
    render();
    if (action === "import" && !inspecting) focusLead();
    notify(msg);
  } catch (e) {
    if ($("modal").open) {
      $("warning").textContent = e.message;
    } else notify(e.message);
  } finally {
    mutating = false;
    document.body.classList.remove("busy");
  }
}
function resetList() {
  selected = 0;
  inspecting = false;
  screen = "home";
  tab = "analysis";
  search = region = filter = "";
  reverse = false;
  style = "catalog";
}
function download(name, text) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const btn = (act, label, sym, css = "", attrs = "") =>
  `<button class="${css}" data-act="${act}" ${attrs}>${sym ? icon(sym) : ""}${label}</button>`;
const stage = (l) =>
  l.work.status === "new" && l.ai.issue ? "blocked" : l.work.status;
const status = (l) => {
  const key = stage(l);
  return `<span class="status ${key}">${key === "blocked" ? "要確認" : states[key]}</span>`;
};
const highFit = (l) =>
  l.ai.score >= 80 && !l.ai.issue && l.work.status !== "hold";
const matchFilter = (l, key) =>
  !key || (key === "high" ? highFit(l) : stage(l) === key);
const quickViews = [
  ["", "候補企業", "offices", "社"],
  ["high", "高適合", "target", "社"],
  ["draft", "下書き", "pencil", "件"],
  ["blocked", "要確認", "alert", "社"],
];
const condition = (key) =>
  quickViews.find(([k]) => k === key)?.[1] || states[key];

function updateQuickViews() {
  for (const b of document.querySelectorAll("[data-act=quick]"))
    b.setAttribute(
      "aria-pressed",
      screen === "home" && filter === b.dataset.key,
    );
  for (const b of document.querySelectorAll("[data-act=market]"))
    b.setAttribute(
      "aria-pressed",
      screen === "home" && region === b.dataset.region,
    );
}
function renderMarkets() {
  const totals = new Map();
  for (const {
    info: { country: code },
  } of view.leads)
    totals.set(code, (totals.get(code) || 0) + 1);
  const ordered = [...totals].sort((a, b) => b[1] - a[1]);
  $("markets").innerHTML =
    `<div class="rail-label">国・地域</div>` +
    ordered
      .slice(0, 5)
      .map(([code, n]) =>
        btn(
          "market",
          flag(code) + `<small>${n}</small>`,
          null,
          "",
          `data-region="${E(code)}"`,
        ),
      )
      .join("") +
    btn("regions", "すべての国・地域" + icon("next", 15), "globe", "more");
}
const tone = (s) => (s >= 80 ? "good" : s >= 60 ? "mid" : "low");
function hasUnsavedChanges() {
  if ($("save") && !$("save").disabled) return true;
  if (!$("notes")) return false;
  const work = current().work;
  return $("notes").value !== work.notes || $("due").value !== work.due;
}
window.addEventListener("beforeunload", (event) => {
  if (!hasUnsavedChanges()) return;
  event.preventDefault();
  event.returnValue = true;
});
function render() {
  document.body.classList.toggle("inspecting", inspecting);
  $("nav").innerHTML = [
    ["home", "リード探索", "compass"],
    ["board", "案件ボード", "board"],
    ["ready", "承認済み", "check"],
  ]
    .map(([s, t, i]) =>
      btn(
        s,
        t +
          (s === "ready"
            ? `<span class="num">${approved().length}</span>`
            : ""),
        i,
        screen === s ? "active" : "",
        `title="${t}" ${screen === s ? 'aria-current="page"' : ""}`,
      ),
    )
    .join("");
  $("guide").innerHTML = icon("help", 18) + "<span>使い方ガイド</span>";
  renderMarkets();
  $("mode").textContent = offline
    ? "オフライン版  ·  Rust / WebAssembly"
    : "Rust / SQLite  ·  " + (view.llm ? "クラウド生成対応" : "ローカル分析");
  const title = {
    home: "海外リード探索",
    board: "案件ボード",
    ready: "承認済みリスト",
  }[screen];
  const action =
    screen === "ready"
      ? btn(
          "export",
          "CSV 出力",
          "download",
          "primary",
          approved().length ? "" : "disabled",
        )
      : btn("import", "企業を追加", "plus", "primary import");
  $("hero").innerHTML = `
    <div class="page-title">
      <h1>${title}</h1>
      ${btn("product", E(view.title) + icon("down", 15), "cube", "switch")}
      ${action}
    </div>
    <div class="metrics panel" role="group" aria-label="企業リストのクイック絞り込み">
      ${quickViews
        .map(([key, label, sym, unit]) =>
          btn(
            "quick",
            `<span class="stat-icon">${icon(sym, 21)}</span><span>${label}<strong>${view.leads.filter((l) => matchFilter(l, key)).length}<small>${unit}</small></strong></span>`,
            null,
            "metric",
            `data-key="${key}" title="${label}を表示"`,
          ),
        )
        .join("")}
    </div>`;
  updateQuickViews();
  if (screen === "board") return board();
  $("app").innerHTML = `
    <div class="split">
      <section class="panel left">
        <div class="toolbar">
          <h2>${screen === "ready" ? "承認済み" : "企業リスト"} <span id="num" aria-live="polite"></span></h2>
          <div class="tools">
            <label class="search">${icon("search", 17)}<input type="search" id="search" value="${E(search)}" placeholder="企業名で検索" aria-label="企業名で検索" aria-keyshortcuts="/"><kbd>/</kbd></label>
            ${btn("filter", "<span>絞り込み</span>", "filter", "refine", 'aria-label="絞り込み" title="絞り込み"')}
          </div>
        </div>
        <div id="list"></div>
      </section>
      <aside class="panel" id="detail" aria-label="企業詳細"></aside>
    </div>`;
  $("search").oninput = (e) => {
    if (hasUnsavedChanges()) {
      e.target.value = search;
      notify("先に変更を保存してください");
      return;
    }
    search = e.target.value;
    list();
  };
  list();
}
function list() {
  const leads = view.leads.filter(
    (l) =>
      (screen !== "ready" || l.work.status === "approved") &&
      (!search ||
        l.info.company.toLowerCase().includes(search.toLowerCase().trim())) &&
      (!region || l.info.country === region) &&
      matchFilter(l, filter),
  );
  if (reverse) leads.reverse();
  sequence = leads.map((l) => l.id);
  if (!sequence.includes(selected)) {
    selected = leads[0]?.id;
    tab = "analysis";
  }
  $("num").textContent = leads.length;
  updateQuickViews();
  document
    .querySelector(".refine")
    .classList.toggle("on", !!region || !!filter);
  const applied = [
    region && (country[region] || region),
    filter && condition(filter),
  ].filter(Boolean);
  $("list").innerHTML =
    (applied.length
      ? `<button class="clear" data-act="unfilter" title="絞り込みを解除">${E(applied.join(" / "))} ${icon("cross", 14)}</button>`
      : "") +
    `<div class="row labels"><span>企業名</span><span>国・地域</span><button data-act="sort" class="plain">適合度${icon(reverse ? "up" : "sort", 14)}</button><span>ステータス</span><span></span></div>` +
    (leads.length
      ? leads
          .map(
            (
              l,
            ) => `<button class="row lead ${l.id === selected ? "selected" : ""}" data-act="select" data-id="${l.id}" aria-pressed="${l.id === selected}">
 <span class="firm">${logo(l)}<span><b>${E(l.info.company)}</b><small><span class="compact-country">${E(country[l.info.country] || l.info.country)}</span><span class="lead-channel">${channel[l.info.channel]}</span></small></span></span>
 <span class="country">${flag(l.info.country)}</span><span class="score ${tone(l.ai.score)}">${l.ai.score}<span><i style="width:${l.ai.score}%"></i></span></span>
 <span>${status(l)}</span>${icon("next", 16)}</button>`,
          )
          .join("")
      : `<div class="empty">${icon("search", 30)}<h3>${screen === "ready" && !approved().length ? "承認済みの提案はありません" : "一致する企業はありません"}</h3>${btn("home", "リード探索に戻る")}</div>`);
  detail();
}
function detail() {
  $("detail").scrollTop = 0;
  const l = current();
  if (!l) inspecting = false;
  document.body.classList.toggle("inspecting", inspecting);
  $("detail").hidden = !l;
  if (!l) {
    $("detail").replaceChildren();
    return;
  }
  let { info: c, ai: a, work: w } = l;
  $("detail").innerHTML = `<div class="pager">
      ${btn("return", "企業リスト", "back", "plain return")}
      <span class="detail-title">企業詳細</span>
      <span class="position">${sequence.indexOf(selected) + 1} / ${sequence.length}</span>
      ${btn("prev", "", "back", "plain", 'aria-label="前の企業" ' + (selected === sequence[0] ? "disabled" : ""))}
      ${btn("next", "", "next", "plain", 'aria-label="次の企業" ' + (selected === sequence.at(-1) ? "disabled" : ""))}
    </div>
    <div class="identity">${logo(l, true)}<div><h2>${E(c.company)}</h2><div class="meta">${flag(c.country)} <i></i>${channel[c.channel]}</div></div>
 <button class="ring ${tone(a.score)}" data-act="breakdown" aria-label="適合度の内訳" style="--score:${a.score}%"><b>${a.score}</b><small>適合度</small></button></div>
 <div class="tabs">${[
   ["analysis", "適合分析", "spark"],
   ["mail", "英文メール", "mail"],
   ["note", "活動記録", "note"],
 ]
   .map(([k, t, i]) =>
     btn(k, t, i, tab === k ? "active" : "", `aria-pressed="${tab === k}"`),
   )
   .join("")}</div>
 <div class="content">${tab === "analysis" ? analysis(l) : tab === "mail" ? mail(l) : notes(w)}</div>`;
  if ($("body")) {
    const dirty = () => {
      $("save").disabled = false;
      if ($("approve")) $("approve").disabled = true;
      document
        .querySelectorAll("[data-act=print]")
        .forEach((b) => (b.disabled = true));
      if ($("review")) $("review").disabled = true;
      $("saveHint").hidden = false;
    };
    $("subject").oninput = $("body").oninput = dirty;
    if ($("review"))
      $("review").onchange = () => {
        $("approve").disabled = !$("review").checked;
      };
  }
}
function analysis(l) {
  const { info: c, ai: a, work: w } = l;
  const start = a.hit_start,
    end = start + a.hit.length;
  const q = a.hit
    ? E(a.quote.slice(0, start)) +
      "<mark>" +
      E(a.quote.slice(start, end)) +
      "</mark>" +
      E(a.quote.slice(end))
    : E(a.quote);
  return `<section class="insight"><div class="heading"><h3>${icon("spark", 19)} AI 分析サマリー</h3>${btn("breakdown", "スコア内訳" + icon("next", 14), null, "plain small")}</div>
 <p class="summary">${E(a.reason)}</p>
 <div class="tags">${[
   a.hit ? "商材一致" : "",
   a.points[1] === 25 ? "卸売チャネル" : "",
   a.points[2] === 15 ? "日本商材の取扱い" : "",
   a.points[4] >= 15 ? "仕入意欲あり" : "",
 ]
   .filter(Boolean)
   .map((t) => `<span>${icon("tick", 14)}${t}</span>`)
   .join("")}</div></section>
 <div class="heading"><h3>${icon("link", 17)} 判定の根拠</h3>${btn("source", "原文を確認" + icon("next", 14), null, "plain small")}</div>
 <blockquote>“${q}”<cite>${icon("note", 14)}${E(c.source)}</cite></blockquote>
 <div class="contact">${icon("mail", 17)} <span>${E(c.email || "メールアドレス未登録")}</span>${c.email ? btn("copyEmail", "", "file", "plain", 'title="アドレスをコピー" aria-label="アドレスをコピー"') : ""}</div>
 ${w.status === "approved" ? btn("print", "営業シートを印刷 / PDF", "note", "full") : ""}
 ${a.issue ? `<p class="risk">${E(a.issue)}。提案作成は停止中です。</p>` : ""}
 <div class="actions">${w.status === "hold" ? btn("restore", "保留を解除", "back", "grow") : btn("hold", "保留", "pause") + (w.body ? btn("mail", w.status === "approved" ? "承認済みメールを表示" : "下書きを開く", "mail", "primary grow") : btn("draft", "英文メールを作成", "spark", "primary grow", a.issue ? "disabled" : ""))}</div>`;
}
function mail(l) {
  const { ai: a, work: w, info: c } = l;
  if (a.issue || w.status === "hold")
    return `<div class="empty">${icon("pause", 32)}<p>${E(a.issue || "保留中です")}</p>${btn("analysis", "分析に戻る", "back")}</div>`;
  return `<div class="heading"><h3>提案の目的</h3><small>${E(w.method || "ローカル提案")}</small></div>
 <div class="inline"><select id="style" aria-label="提案の目的">${options({ catalog: "カタログのご案内", sample: "サンプルのご提案", intro: "仕入担当者のご紹介" }, style)}</select>${btn("draft", w.body ? "再作成" : "作成", "spark")}${view.llm ? btn("cloud", "AI 生成") : ""}</div>
 <details><summary>原文と照合する</summary><q>${E(c.evidence)}</q></details>
 ${
   !w.body
     ? '<p class="muted">選んだ目的と根拠から英文を組み立てます。</p>'
     : `<div class="contact address">${status(l)} <span>${E(c.email)}</span></div>
 <label class="field">件名<input id="subject" maxlength="180" value="${E(w.subject)}"></label>
 <label class="field">本文<textarea id="body" rows="8" maxlength="3000">${E(w.body)}</textarea></label>
 <small id="saveHint" hidden>変更を保存してから、もう一度内容を確認してください。</small>
 <div class="inline">${btn("save", "変更を保存", "note", "", 'id="save" disabled')}${btn("copy", "文面をコピー", "file")}</div>
 ${l.review ? `<p class="risk" role="alert"><b>承認前チェック</b>　${E(l.review)}。修正して保存してください。</p>` : w.status === "approved" ? '<p class="success">承認済みリストから CSV を出力できます。</p>' + btn("print", "営業シートを印刷 / PDF", "note", "full") : `<label class="review"><input type="checkbox" id="review">宛先、引用元、提案内容を確認しました</label>${btn("approve", "承認リストに追加", "tick", "primary full", 'id="approve" disabled')}`}`
 }
 <small class="hint">デモでは実際のメール送信は行いません。</small>`;
}
function notes(w) {
  return `<label class="field">次回の連絡日<input type="date" id="due" value="${E(w.due)}"></label>
 <label class="field">営業メモ<textarea id="notes" maxlength="600" placeholder="例：次回は希望ロットを確認する" rows="4">${E(w.notes)}</textarea></label>
 ${btn("record", "フォロー情報を保存", "tick", "full primary")}
 <h3 class="log">活動履歴</h3>${
   w.events.length
     ? w.events
         .slice()
         .reverse()
         .map((t) => `<p class="event">${E(t)}</p>`)
         .join("")
     : "<small>まだ活動はありません</small>"
 }`;
}
function board() {
  const lanes = [
    ["new", "未対応", "新しい企業を追加すると、ここに表示されます。"],
    [
      "draft",
      "下書き",
      "企業の詳細から英文メールを作成すると、ここで確認できます。",
    ],
    [
      "approved",
      "承認済み",
      "文面を確認して承認した提案は、CSV や PDF で引き継げます。",
    ],
    [
      "hold",
      "保留・要確認",
      "保留した企業や、連絡前に確認が必要な企業を表示します。",
    ],
  ];
  $("app").innerHTML =
    '<div class="board">' +
    lanes
      .map(([key, label, help]) => {
        const cards = view.leads.filter(
          (l) => stage(l) === key || (key === "hold" && stage(l) === "blocked"),
        );
        return `<section class="lane"><h3><span class="status ${key}">${label}</span> ${cards.length}</h3>${
          cards
            .map(
              (l) => `<button data-act="open" data-id="${l.id}">
          <span class="firm">${logo(l)}<span><b>${E(l.info.company)}</b><small>${E(country[l.info.country] || l.info.country)} · 適合度 ${l.ai.score}</small></span></span>
          ${key === "hold" ? `<small class="reason ${stage(l)}">${stage(l) === "hold" ? "保留中" : E(l.ai.issue)}</small>` : ""}
          ${l.work.due ? `<small>${icon("calendar", 14)} ${E(l.work.due)}</small>` : ""}
          ${l.work.notes ? `<div>${E(l.work.notes.slice(0, 80))}</div>` : ""}
        </button>`,
            )
            .join("") ||
          `<p class="muted">${icon({ draft: "mail", approved: "check", new: "offices", hold: "pause" }[key], 26)}${help}</p>`
        }</section>`;
      })
      .join("") +
    "</div>";
}
function options(o, v) {
  return Object.entries(o)
    .map(
      ([k, t]) =>
        `<option value="${E(k)}" ${k === v ? "selected" : ""}>${E(t)}</option>`,
    )
    .join("");
}
function modal(title, html) {
  $("modal").innerHTML =
    `<div class="heading"><h2>${title}</h2>${btn("close", "", "cross", "plain", 'aria-label="閉じる"')}</div>${html}<div id="warning" role="alert"></div>`;
  $("modal").showModal();
}
function pop(key, l) {
  switch (key) {
    case "source":
      return modal(
        "根拠を確認",
        `<p>${E(l.info.source)}</p><blockquote>${E(l.info.evidence)}</blockquote><p>キーワード：<strong>${E(l.ai.hit || "一致なし")}</strong></p><small>登録された抜粋を表示しています。サンプル企業および出典は架空です。外部サイトの確認は行いません。</small>`,
      );
    case "breakdown":
      return modal(
        "適合度の内訳",
        `<h3>${E(l.info.company)} · ${l.ai.score} / 100</h3>${["商品キーワード", "販売チャネル", "日本商材・輸入の記載", "連絡先あり", "仕入意欲（機械学習）"].map((name, i) => `<div class="factor"><span>${name}</span><meter min="0" max="${sizeMax[i]}" value="${l.ai.points[i]}"></meter><b>${l.ai.points[i]} / ${sizeMax[i]}</b></div>`).join("")}<p>英語の例文 28 件で学習したナイーブベイズ分類器が、仕入れに関する表現を評価します。残りの 80 点はルールで計算します。</p><small>営業先を比較するための参考値です。成約確率ではありません。高適合は 80 点以上で提案作成が可能な企業です。</small>`,
      );
    case "filter":
      return modal(
        "絞り込み",
        `<label class="field">国・地域<select id="reg">${options({ "": "すべての国・地域", ...Object.fromEntries([...new Set(view.leads.map((l) => l.info.country))].map((c) => [c, country[c] || c])) }, region)}</select></label>
 <label class="field">条件<select id="fil">${options({ "": "すべて", high: "高適合（80 点以上・提案可能）", ...(screen === "ready" ? {} : { ...states, blocked: "要確認" }) }, filter)}</select></label>
 <div class="actions">${btn("clear", "リセット")}${btn("apply", "絞り込む", "tick", "primary grow")}</div>`,
      );
    case "regions":
      return modal(
        "国・地域を選択",
        `<div class="market-list">${[
          ...new Set(view.leads.map((l) => l.info.country)),
        ]
          .map((code) =>
            btn(
              "market",
              flag(code) +
                `<small>${view.leads.filter((l) => l.info.country === code).length}</small>`,
              null,
              "",
              `data-region="${E(code)}"`,
            ),
          )
          .join("")}</div>`,
      );
    case "product":
      return modal(
        "提案する商材を選択",
        `<p>商材に合わせて全社の適合度を再計算します。下書きと承認状況は商材ごとに保存されます。</p>${[
          ["arita", "有田焼テーブルウェア", "陶磁器・ホテル・食器の専門店"],
          ["yame", "八女抹茶", "茶葉の輸入・食品小売・カフェ"],
        ]
          .map(([k, n, t]) =>
            btn(
              k,
              `<span>${n}<small>${t}</small></span>${view.product === k ? icon("tick") : ""}`,
              "cube",
              "productline",
            ),
          )
          .join("")}`,
      );
    case "import":
      return modal(
        "企業を追加",
        `${btn("newLead", "1 社ずつ入力", "note", "full")}<h3 class="log">CSV 一括取込</h3><p>英語の仕入情報を含む CSV を選んでください。企業名と国、またはメールが一致する重複行はスキップします。</p>
 <a id="example" download="minato-example.csv" href="${offline ? "data:text/csv;base64," + window.MINATO_CSV : "/example.csv"}">サンプル CSV をダウンロード ↓</a><label class="field">UTF-8 ・ 200 KB 以内 ・ 合計 150 社まで<input id="file" type="file" accept=".csv,text/csv"></label>
 <small>国は英字 2 文字、業種は wholesale / retail / hospitality / other。出典と英語の原文が必要です。機密情報・個人情報は入力しないでください。</small>
 <div class="actions">${btn("close", "キャンセル")}${btn("upload", "取り込んで分析", "upload", "primary grow")}</div>`,
      );
    case "guide":
      return modal(
        "Minato の使い方",
        `<p>有田焼の海外販路を探す、架空の商社の営業担当者としてお試しください。</p><ol><li>候補企業の適合度と引用元を確認。商材を八女抹茶に変えると優先順位が変わります。画面上部の件数を押すと企業を絞り込めます。</li><li>英文メールを作成。目的を変更し、下書きを編集して内容を確認します。</li><li>承認した提案を CSV に出力。活動記録からフォロー予定も残せます。</li></ol><p>キーボードでは / で検索、企業を選んだ後に ↑ ↓ で前後の企業を確認できます。</p><p>データは架空です。ローカルでは機械学習で順位付けし、抜粋と定型文を組み合わせます。生成 AI はサーバーの設定時のみ利用できます。</p>${btn("close", "始める", "arrow", "primary full")}`,
      );
    case "settings":
      return modal(
        "ワークスペース",
        `<h3>Minato Trading</h3><p>${offline ? "このブラウザにデータを保存します。ブラウザの設定によっては終了時に破棄されます。" : "ブラウザごとのデモ環境です。セッションの有効期間は最大 30 日です。"}</p><p>生成 AI：${view.llm ? "利用可能（手動実行）" : "オフ・ローカル分析のみ"}</p>${btn("guide", "使い方", "help", "full")}${btn("reset", "デモデータを初期化", null, "full danger")}`,
      );
  }
}
async function copyText(s) {
  try {
    await navigator.clipboard.writeText(s);
    notify("コピーしました");
  } catch {
    modal(
      "テキストをコピー",
      `<textarea readonly rows="8" id="copied">${E(s)}</textarea>`,
    );
    $("copied").select();
  }
}
function focusLead() {
  const row = document.querySelector(".lead.selected");
  row?.focus({ preventScroll: true });
  row?.scrollIntoView({ block: "nearest" });
}
document.addEventListener("keydown", (event) => {
  if (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    $("modal").open ||
    mutating
  )
    return;
  if (event.target.closest("textarea,input,select,[contenteditable]")) return;
  const action = { ArrowDown: "next", ArrowUp: "prev", Escape: "return" }[
    event.key
  ];
  if (event.key === "/" && $("search") && !inspecting) {
    event.preventDefault();
    $("search").focus();
  } else if (
    action &&
    (action === "return" ? inspecting : event.target.closest(".lead,.pager"))
  ) {
    event.preventDefault();
    document.querySelector(`[data-act="${action}"]`)?.click();
  }
});
matchMedia("(max-width: 939px)").addEventListener("change", ({ matches }) => {
  // Keep an active editor visible without rebuilding its unsaved form.
  inspecting = matches && !!$("detail") && hasUnsavedChanges();
  if (inspecting) listScroll = window.scrollY;
  document.body.classList.toggle("inspecting", inspecting);
  if (inspecting) window.scrollTo(0, 0);
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  e.preventDefault();
  if (mutating) return;
  const k = b.dataset.act,
    l = current(),
    id = selected;
  if (k === "export" && hasUnsavedChanges()) {
    notify("先に変更を保存してください");
    return;
  }
  if (
    hasUnsavedChanges() &&
    ![
      "save",
      "copy",
      "close",
      "guide",
      "settings",
      "source",
      "breakdown",
      "record",
      "filter",
      "regions",
      "product",
      "import",
      "newLead",
    ].includes(k) &&
    !confirm("未保存の変更を破棄しますか？")
  )
    return;
  switch (k) {
    case "quick":
    case "market": {
      let nextFilter = screen === "home" ? filter : "";
      let nextRegion = screen === "home" ? region : "";
      if (k === "market") {
        nextRegion = nextRegion === b.dataset.region ? "" : b.dataset.region;
      } else {
        nextFilter = nextFilter === b.dataset.key ? "" : b.dataset.key;
        if (!b.dataset.key) nextRegion = "";
      }
      $("modal").close();
      resetList();
      region = nextRegion;
      filter = nextFilter;
      render();
      window.scrollTo(0, 0);
      break;
    }
    case "home":
    case "board":
    case "ready":
      resetList();
      screen = k;
      render();
      window.scrollTo(0, 0);
      break;
    case "sort":
      reverse = !reverse;
      list();
      break;
    case "apply":
      filter = $("fil").value;
      region = $("reg").value;
      $("modal").close();
      list();
      break;
    case "unfilter":
      region = filter = "";
      list();
      break;
    case "clear":
      region = filter = search = "";
      $("modal").close();
      render();
      break;
    case "return":
      inspecting = false;
      list();
      window.scrollTo(0, listScroll);
      focusLead();
      break;
    case "prev":
    case "next":
    case "select":
    case "open": {
      const step = k === "next" || k === "prev";
      const nextId = step
        ? sequence[sequence.indexOf(id) + (k === "next" ? 1 : -1)]
        : Number(b.dataset.id);
      if (!nextId) break;
      if (k === "open") resetList();
      const compact = matchMedia("(max-width: 939px)").matches;
      if (!inspecting) listScroll = k === "open" ? 0 : window.scrollY;
      inspecting = compact;
      selected = nextId;
      tab =
        k !== "open"
          ? "analysis"
          : stage(current()) === "draft"
            ? "mail"
            : stage(current()) === "new"
              ? "note"
              : "analysis";
      style = "catalog";
      if (k === "open") render();
      else list();
      if (compact) {
        window.scrollTo(0, 0);
        $("detail").querySelector(".return").focus({ preventScroll: true });
      } else focusLead();
      break;
    }
    case "analysis":
    case "mail":
    case "note":
      tab = k;
      detail();
      if (inspecting) window.scrollTo(0, 0);
      break;
    case "draft":
    case "cloud":
      if (
        l.work.body &&
        !confirm("既存の文面を置き換えます。承認済みの場合は再承認が必要です。")
      )
        return;
      if (
        k === "cloud" &&
        !confirm(
          "企業名・業種・原文・商材・目的を OpenAI に送信して生成しますか？",
        )
      )
        return;
      style = $("style")?.value || "catalog";
      await act("draft", { id, style }, k === "cloud");
      break;
    case "hold":
    case "restore":
      await act(k, { id });
      break;
    case "save":
      await act("save", {
        id,
        subject: $("subject").value,
        body: $("body").value,
      });
      break;
    case "approve":
      await act("approve", { id, confirmed: $("review").checked });
      break;
    case "record":
      await act("note", { id, notes: $("notes").value, due: $("due").value });
      break;
    case "upload": {
      const file = $("file").files[0];
      if (!file || file.size > 200000) {
        $("warning").textContent =
          "200 KB 以内の CSV ファイルを選択してください";
        return;
      }
      await act("import", { csv: await file.text() });
      break;
    }
    case "print":
      await act("print", { id });
      break;
    case "newLead":
      manualLead();
      break;
    case "register": {
      const fields = [
        "company",
        "country",
        "channel",
        "email",
        "source",
        "evidence",
      ];
      const encode = (x) => '"' + x.replaceAll('"', '""') + '"';
      const csv =
        fields.join(",") +
        "\n" +
        fields
          .map((f) =>
            encode(
              $("add-" + f)
                .value.trim()
                .replace(/[\n\r]+/g, " "),
            ),
          )
          .join(",");
      await act("import", { csv });
      break;
    }
    case "export":
      await act("export");
      break;
    case "arita":
    case "yame":
      await act("product", { product: k });
      break;
    case "reset":
      if (confirm("すべての追加企業、下書き、承認、活動履歴を削除しますか？"))
        await act("reset");
      break;
    case "copyEmail":
      await copyText(l.info.email);
      break;
    case "copy":
      await copyText($("subject").value + "\n\n" + $("body").value);
      break;
    case "close":
      $("modal").close();
      break;
    default:
      pop(k, l);
  }
});
api()
  .then(render)
  .catch((e) => {
    $("app").textContent = "読み込みに失敗しました。" + e.message;
  });

function manualLead() {
  modal(
    "企業情報を入力",
    `<label class="field">企業名<input id="add-company" maxlength="64" placeholder="River Trading"></label>
 <div class="inline"><label>国コード<input id="add-country" maxlength="2" value="US"></label>
 <label>業種<select id="add-channel">${options(channel, "wholesale")}</select></label></div>
 <label class="field">メール（任意）<input id="add-email" placeholder="buying@river.example"></label>
 <label class="field">出典名<input id="add-source" placeholder="River / Buyer brief"></label>
 <label class="field">企業紹介・仕入情報の原文（英語）<textarea id="add-evidence" maxlength="1200" rows="4" placeholder="We import Japanese tableware for restaurants."></textarea></label>
 <small>公開情報を確認のうえ、個人情報を含まないサンプルを使用してください。</small>
 <div class="actions">${btn("import", "CSV 取込")}${btn("register", "登録して分析", "spark", "primary grow")}</div>`,
  );
}
function printLead(l) {
  const { info: c, work: w, ai: a } = l;
  if (w.status !== "approved" || a.issue) return;
  const sheet = document.createElement("article");
  sheet.id = "sheet";
  sheet.innerHTML = `<div class="heading"><b>Minato　/　営業引継ぎシート</b>${status(l)}</div>
 <h1>${E(c.company)}</h1><p>${E(country[c.country] || c.country)}　·　${channel[c.channel]}　·　${E(c.email)}</p>
 <h3>${view.title}　/　適合度 ${a.score} 点</h3><p>${E(a.reason)}</p>
 <blockquote>${E(a.quote)}<cite>${E(c.source)}</cite></blockquote>
 <h3>承認済みの英文提案　/　未送信</h3><b>${E(w.subject)}</b><p class="sheettext">${E(w.body)}</p>
 <h3>次回の連絡　${E(w.due || "日程未定")}</h3><p class="sheettext">${E(w.notes || "メモなし")}</p>
 <small>Minato Trading · デモ用資料　/　宛先・条件を再確認のうえご利用ください。</small>`;
  document.body.append(sheet);
  try {
    window.print();
  } finally {
    sheet.remove();
  }
}
