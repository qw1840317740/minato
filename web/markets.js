// A fixed basket for every market. Requests contain no lead data, user amounts,
// API credentials, or browsing history. Refresh is opt-in even in the ZIP.
const currencies = {
  US: ["USD", "サンフランシスコ", "America/Los_Angeles"],
  CA: ["CAD", "バンクーバー", "America/Vancouver"],
  AU: ["AUD", "シドニー", "Australia/Sydney"],
  SG: ["SGD", "シンガポール", "Asia/Singapore"],
  NZ: ["NZD", "オークランド", "Pacific/Auckland"],
  GB: ["GBP", "ロンドン", "Europe/London"],
  DE: ["EUR", "ハンブルク", "Europe/Berlin"],
  DK: ["DKK", "コペンハーゲン", "Europe/Copenhagen"],
  FR: ["EUR", "マルセイユ", "Europe/Paris"],
  ES: ["EUR", "バルセロナ", "Europe/Madrid"],
};
const basket = "USD,SGD,DKK,EUR,CAD,GBP,AUD,NZD";
let rates = parseQuotes(snapshot),
  checked = false,
  updating = false,
  activeCode;
function parseQuotes(raw) {
  if (!Array.isArray(raw) || raw.length > 600) throw Error("Invalid series");
  const rows = new Map();
  for (const { date, base, quote, rate } of raw) {
    if (
      base !== "JPY" ||
      !basket.split(",").includes(quote) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      !Number.isFinite(rate) ||
      rate <= 0 ||
      rate > 1000 ||
      rate < 1e-7
    )
      throw Error("Invalid market data");
    if (!rows.has(date)) rows.set(date, {});
    if (quote in rows.get(date)) throw Error("Duplicate quote");
    rows.get(date)[quote] = rate;
  }
  const result = [...rows.keys()]
    .sort()
    .filter((day) => Object.keys(rows.get(day)).length === 8)
    .map((day) => ({ day, values: rows.get(day) }))
    .slice(-30);
  if (result.length < 2) throw Error("Incomplete series");
  return result;
}

function marketInfo(code) {
  const [unit, city, zone] = currencies[code];
  const values = rates.map((t) => 1 / t.values[unit]);
  const price = values.at(-1);
  const change = 100 * (price / values.at(-2) - 1);
  const delta = (change > 0 ? "+" : "") + change.toFixed(2) + "%";
  const clock = new Intl.DateTimeFormat("ja-JP", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  const date = rates.at(-1).day;
  return { unit, city, zone, clock, price, date, change, delta, values };
}

function trend(series, large = false) {
  const w = large ? 360 : 78,
    h = large ? 86 : 27;
  const low = Math.min(...series),
    high = Math.max(...series);
  const path = series.map((p, i) => [
    ((w * i) / (series.length - 1)).toFixed(2),
    low === high
      ? h / 2
      : (4 + ((h - 8) * (high - p)) / (high - low)).toFixed(2),
  ]);
  const d = path.map((p) => p.join(",")).join(" ");
  return `<svg class="trend" viewBox="0 0 ${w} ${h}" aria-hidden="true" width="${w}" height="${h}">
     <polygon points="0,${h} ${d} ${w},${h}" fill="currentColor" opacity=".09"/>
     <polyline points="${d}" fill="none" stroke="currentColor" stroke-width="${large ? 2 : 1.4}" stroke-linejoin="round"/>
     <circle cx="${w}" cy="${path.at(-1)[1]}" r="${large ? 3 : 2}" fill="currentColor"/></svg>`;
}

function marketTicker(el, routes) {
  if (!routes.includes(activeCode)) activeCode = routes[0];
  if (!activeCode) return () => {};
  function paint() {
    const { unit, date, price, values, delta, change } = marketInfo(activeCode);
    el.innerHTML = `<button class="quote" data-act="exchange" data-region="${activeCode}" aria-label="市場情報と為替換算 ${unit} JPY">
      <span><b>${unit} / JPY</b><small>${date} · ECB</small></span>
      ${trend(values)}
      <span><b>${price.toFixed(2)}</b><small class="${change < 0 ? "fall" : "rise"}">${delta}</small></span>
      ${icon("next", 15)}
    </button>`;
  }
  paint();
  el.addEventListener("quotes", paint);
  return () => el.removeEventListener("quotes", paint);
}

async function refreshRates() {
  if (updating) return;
  updating = true;
  const button = $("refresh-fx");
  const live = $("fx-notice");
  live.textContent = "参考レートを取得中…";
  button.disabled = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const from = new Date(Date.now() - 43 * 86400000)
      .toISOString()
      .slice(0, 10);
    const url = `https://api.frankfurter.dev/v2/rates?base=JPY&quotes=${basket}&providers=ECB&from=${from}`;
    const res = await fetch(url, {
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    });
    if (!res.ok) throw Error("Provider unavailable");
    const next = parseQuotes(await res.json());
    if (
      next.at(-1).day < rates.at(-1).day ||
      next.at(-1).day > new Date().toISOString().slice(0, 10)
    )
      throw Error("Stale series");
    rates = next;
    checked = true;
    document.querySelector(".ticker")?.dispatchEvent(new Event("quotes"));
    if ($("fx-market") && $("modal").open) renderQuote();
    live.textContent = "最新の公表分を確認しました。";
  } catch {
    live.textContent =
      "更新できませんでした。表示中の参考レートを保持しています。";
  } finally {
    clearTimeout(timer);
    updating = false;
    button.disabled = false;
  }
}

// Historical inspection never changes the reference rate used for the quote.
function inspectTrend(values) {
  const input = $("fx-cursor");
  const plot = input.parentElement;
  const tip = $("fx-tip");
  const last = values.length - 1;
  function inspect() {
    const i = input.valueAsNumber;
    const label = rates[i].day + " · " + values[i].toFixed(2);
    input.setAttribute("aria-valuetext", label + " 円");
    plot.style.setProperty("--cursor", (100 * i) / last + "%");
    tip.textContent = label;
  }
  input.oninput = inspect;
  input.onpointermove = input.onpointerdown = (event) => {
    const bounds = input.getBoundingClientRect();
    input.value = Math.round(
      (last * (event.clientX - bounds.left)) / bounds.width,
    );
    inspect();
  };
  inspect();
}

function renderQuote() {
  const code = $("fx-market").value;
  activeCode = code;
  const { unit, city, clock, price, date, change, delta, values } =
    marketInfo(code);
  const leads = view.leads.filter((l) => l.info.country === code);
  $("fx-clock").textContent = `${city}　${clock} 現地`;
  $("fx-graph").innerHTML = `
   <div class="price-line"><b>${unit} / JPY</b><strong>${price.toFixed(2)}</strong><span class="${change < 0 ? "fall" : "rise"}">前回比 ${delta}</span></div>
   <div class="history">
     ${trend(values, true)}
     <input id="fx-cursor" type="range" min="0" max="${values.length - 1}" value="${values.length - 1}" aria-label="${unit} / JPY の過去の参考レート">
     <span id="fx-tip" aria-hidden="true"></span>
   </div>
   <div class="fx-period"><span>${rates[0].day}</span><span>${date}</span></div>`;
  $("fx-graph").querySelector("polyline").setAttribute("pathLength","1");
  inspectTrend(values);
  $("fx-asof").textContent =
    `${checked ? "取得データ" : "同梱データ"}　·　${date} 公表分`;
  $("fx-link").innerHTML = btn(
    "market",
    `${country[code]}の企業を見る（${leads.length}社）` + icon("arrow"),
    null,
    "primary full",
    `data-region="${code}"`,
  );
  const amount = $("fx-amount");
  amount.oninput = () => {
    const n = amount.valueAsNumber;
    $("fx-total").textContent =
      amount.validity.valid && Number.isFinite(n)
        ? (n / price).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }) +
          " " +
          unit
        : "—";
  };
  amount.oninput();
  document.querySelector(".ticker")?.dispatchEvent(new Event("quotes"));
}

function showMarket(code) {
  const codes = [...new Set(view.leads.map((l) => l.info.country))].filter(
    (c) => Object.hasOwn(currencies, c),
  );
  modal(
    "市場情報",
    `<div class="fx">
    <div class="fx-line"><select aria-label="市場を選択" id="fx-market">${options(Object.fromEntries(codes.map((c) => [c, country[c]])), code)}</select><span id="fx-clock"></span></div>
    <div id="fx-graph"></div>
    <div class="fx-line"><small id="fx-asof"></small><button id="refresh-fx" class="plain">最新を取得 ${icon("download", 14)}</button></div>
    <small id="fx-notice" role="status"></small>
    <label class="field">見積額を試算（円）<input id="fx-amount" type="number" inputmode="numeric" min="0" step="1" max="999999999999" value="100000" required></label>
    <output for="fx-amount" id="fx-total"></output>
    <small>ECB 参考レート（Frankfurter 経由）。手数料・税・送料は含みません。更新時は為替データのみを取得します。</small>
    <div id="fx-link"></div>
    </div>`,
  );
  renderQuote();
  $("fx-market").onchange = renderQuote;
  $("refresh-fx").onclick = refreshRates;
  const timer = setInterval(() => {
    const el = $("fx-clock");
    if (!el) return;
    const { city, clock } = marketInfo(activeCode);
    el.textContent = `${city}　${clock} 現地`;
  }, 10000);
  $("modal").addEventListener("close", () => clearInterval(timer), {
    once: true,
  });
}
