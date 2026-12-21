"use strict";
// Indicative market points, never customer locations or live shipping data.
const ports = {
  US: [37.77, -122.42],
  CA: [49.28, -123.12],
  AU: [-33.86, 151.2],
  SG: [1.29, 103.85],
  NZ: [-36.85, 174.76],
  GB: [51.51, -0.13],
  DE: [53.55, 9.99],
  DK: [55.68, 12.57],
  FR: [43.3, 5.37],
  ES: [41.39, 2.17],
};

function mountAtlas(root, data, product) {
  const tea = data.product === "yame";
  const markets = new Map();
  for (const lead of data.leads) {
    const code = lead.info.country;
    markets.set(code, (markets.get(code) || 0) + 1);
  }
  const picks = data.leads.filter(highFit);
  const arrow = icon("arrow", 19);
  const letters = (line, offset) =>
    [...line]
      .map(
        (letter, index) =>
          `<span class="letter" style="--delay:${(offset + index) * 48}ms">${letter}</span>`,
      )
      .join("");
  const subtitle = tea ? "世界の一杯へ" : "世界の食卓へ";
  root.innerHTML = `
    <div class="voyage">
      <div class="dispatch">
        <div class="kicker"><span>${product.region}</span><i></i>${product.place.toUpperCase()}, JAPAN</div>
        <h1>${letters(tea ? "八女抹茶を、" : "有田焼を、", 0)}<span class="hanko" aria-hidden="true">港</span><br>${letters(subtitle, 5)}<em>。</em></h1>
        <p>${markets.size}か国・地域の${data.leads.length}社から、商材に合う取引先を探す。<br>仕入れの根拠を確かめて、英文の提案書まで。</p>
        <div class="launch">
          ${btn("home", "企業リストを見る" + arrow, null, "start")}
          ${btn("product", "商材を切り替える" + icon("down", 14), null, "change")}
        </div>
        <div class="ticker"></div>
      </div>
      <figure class="exhibit">
       <div class="planet" role="group" aria-label="海外市場の地図">
        <div class="porcelain" aria-hidden="true"></div>
        <canvas aria-hidden="true"></canvas>
        <div class="locations"></div>
       </div>
       <figcaption>
         <span class="hint">${icon("globe", 15)} ドラッグで回転</span>
        <div class="steer">
          <button type="button" class="west" aria-label="西へ回転">${icon("back", 16)}</button>
          <button type="button" class="recenter" aria-label="初期位置に戻す" title="表示を戻す">${icon("target", 16)}</button>
          <button type="button" class="east" aria-label="東へ回転">${icon("next", 16)}</button>
          <button type="button" class="motion"></button>
          <button type="button" data-act="atlas" class="replay" title="演出をもう一度見る" aria-label="演出をもう一度見る"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8.3 8.3 0 1 1 2 8M4 4v6h6"/></svg></button>
        </div>
       </figcaption>
      </figure>
      <canvas class="flight" aria-hidden="true"></canvas>
    </div>
    <div class="shortlist">
      <div class="rank-head"><h2>注目の企業 <span>TOP MATCHES</span></h2>
        ${btn("quick", "高適合の" + picks.length + "社を見る" + arrow, null, "plain", 'data-key="high"' + (picks.length ? "" : " disabled"))}
      </div>
      <div class="rank-list">${
        picks
          .slice(0, 3)
          .map(
            (lead, i) => `
         <button class="pick" data-act="match" data-id="${lead.id}">
          <span class="rank">0${i + 1}</span>
          <span class="buyer"><b>${E(lead.info.company)}</b><span>${flag(lead.info.country)}　/　${channel[lead.info.channel]}</span></span>
          <span class="fit" aria-label="適合度 ${lead.ai.score}" >${lead.ai.score}</span>
          ${icon("arrow", 17)}
         </button>`,
          )
          .join("") ||
        "<p>高適合の企業はありません。企業リストで確認してください。</p>"
      }</div>
    </div>
    <div class="chart-credit"><span>MINATO　 /　 MARKET ATLAS</span><span>デモデータ　·　地図上の点は各市場の代表地点です</span></div>`;
  const routes = [...markets.keys()].filter((code) =>
    Object.hasOwn(ports, code),
  );
  const planet = root.querySelector(".planet");
  const locations = planet.querySelector(".locations");
  const origin = tea ? [33.21, 130.56] : [33.18, 129.88];
  locations.innerHTML =
    `<span class="port source"><i></i><span>${tea ? "八女" : "有田"}</span></span>` +
    routes
      .map(
        (code) =>
          `<button class="port" data-act="exchange" data-region="${code}" aria-label="${country[code]}の企業 ${markets.get(code)}社"><i></i><span>${country[code]} <b>${markets.get(code)}</b></span></button>`,
      )
      .join("");
  const stop = spinGlobe(planet, routes, origin, tea);
  const stopRates = marketTicker(root.querySelector(".ticker"), routes);
  return () => {
    stop?.();
    stopRates();
  };
}

// Rotate unit vectors into an orthographic camera. Cache the surface between
// rotations, so an idle globe only redraws small highlights on the routes.
function spinGlobe(planet, routes, origin, tea) {
  const sphere = planet.querySelector("canvas");
  const ctx = sphere.getContext("2d");
  if (!ctx) return;
  const flight = craneFlight(planet);
  const overlay = document.createElement("canvas");
  overlay.setAttribute("aria-hidden", "true");
  sphere.after(overlay);
  const fx = overlay.getContext("2d");
  const { sin, cos, PI } = Math,
    rad = PI / 180;
  const initial = 175;
  const marks = [...planet.querySelectorAll(".port")];
  const coords = [origin, ...routes.map((c) => ports[c])];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width,
    height,
    r,
    cx,
    cy,
    scale,
    frame,
    dirty = true,
    last = 0,
    paths = [];
  let started,
    elapsed = reduced.matches ? 4000 : 0;
  let lng = initial,
    tilt = 24,
    drag,
    move,
    paused = reduced.matches;
  const accent = "#df3219";
  const controls = planet.parentElement.querySelector(".steer");
  const point = (lat, lon) => [
    cos(lat * rad) * sin(lon * rad),
    sin(lat * rad),
    cos(lat * rad) * cos(lon * rad),
  ];
  const places = coords.map((p) => point(...p));
  const legs = places.slice(1).map((b) => {
    const a = places[0];
    const angle = Math.acos(a.reduce((n, v, i) => n + v * b[i], 0));
    return Array.from({ length: 121 }, (_, i) => {
      const t = i / 120,
        height = 1 + sin(t * PI) * angle * 0.09;
      return a.map(
        (v, j) =>
          (height * (sin(angle * (1 - t)) * v + sin(angle * t) * b[j])) /
          sin(angle),
      );
    });
  });
  function paint() {
    const cl = cos(lng * rad),
      sl = sin(lng * rad),
      ct = cos(tilt * rad),
      st = sin(tilt * rad);
    function project([a, b, c]) {
      const depth = sl * a + cl * c;
      return [
        cx + r * (cl * a - sl * c),
        cy + r * (st * depth - ct * b),
        ct * depth + st * b,
      ];
    }
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    // Use the same projection for land, graticules and market anchors.
    const pigment = tea ? "#23492c" : "#163c78";
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = pigment + "40";
    function grid(fn, start, end) {
      ctx.beginPath();
      let join = false;
      for (let i = start; i <= end; i += 2) {
        const [x, y, z] = project(fn(i));
        if (z >= 0) {
          if (join) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        join = z >= 0;
      }
      ctx.stroke();
    }
    for (let j = -80; j <= 80; j += 10) grid((i) => point(j, i), -180, 180);
    for (let j = -180; j < 180; j += 10) grid((i) => point(i, j), -90, 90);
    // Small ink marks let the glaze and the actual shape of the well show through.
    const dot = Math.max(0.86, r * 0.0078);
    const inks = tea
      ? ["#133a20", "#2e5b39", "#517d45", "#789259"]
      : ["#092562", "#113a86", "#1f50a0", "#426aaf"];
    const blocks = inks.map(() => new Path2D());
    for (let i = 0; i < coastRows.length; i++) {
      const line = coastRows[i],
        lat = ((i - 179.5) * rad) / 2;
      const flat = cos(lat),
        y = sin(lat);
      for (let j = 1; j < line.length; j += 2) {
        for (let k = line[j]; k < line[j + 1]; k++) {
          const a = ((k + 0.5) * PI * 2) / line[0] - PI - lng * rad;
          const d = cos(a) * flat;
          const z = ct * d + st * y;
          if (z < 0) continue;
          const u = flat * sin(a),
            v = st * d - ct * y;
          const x = cx + r * u,
            py = cy + r * v;
          const rim = k === line[j] || k === line[j + 1] - 1;
          const tone = rim ? 0 : 1 + ((k * 7 + i * 11 + ((k * i) % 5)) % 3);
          const size = dot * (rim ? 1.1 : 0.6 + z * 0.35);
          blocks[tone].rect(x - size / 2, py - size / 2, size, size);
        }
      }
    }
    blocks.forEach((p, i) => {
      ctx.fillStyle = inks[i];
      ctx.fill(p);
    });
    ctx.restore();
    // Raised great-circle paths remain visible past the rim until occulted.
    paths = legs.map((leg) =>
      leg
        .map(project)
        .map(([x, y, z]) =>
          z < 0 && Math.hypot(x - cx, y - cy) < r ? null : [x, y],
        ),
    );
    const boxes = [];
    marks.forEach((mark, i) => {
      const [x, y, z] = project(places[i]);
      mark.hidden = z < 0.04;
      if (mark.hidden) return;
      mark.style.left = x + "px";
      mark.style.top = y + "px";
      // Keep unobstructed points above the porcelain, moving captions apart.
      const direction = x > cx ? 1 : -1;
      const label = mark.lastElementChild;
      const length = label.offsetWidth || 82;
      const dx = direction * 12;
      const start = direction === 1 ? x + dx : x + dx - length;
      const margin = Math.min(width * 0.045, 19);
      const left =
        start < -margin
          ? x + 12
          : start + length > width + margin
            ? x - length - 12
            : start;
      const overlaps = (dy) =>
        boxes.some(
          ([x0, x1, y0]) =>
            left < x1 + 3 &&
            left + length + 3 > x0 &&
            Math.abs(y + dy - y0) < 28,
        );
      const shift = [0, -12, 12, -26, 26].find((dy) => !overlaps(dy));
      mark.classList.toggle("compact", shift === undefined);
      label.style.left = left - x + 14 + "px";
      label.style.top = 14 + (shift ?? 0) + "px";
      if (shift !== undefined) boxes.push([left, left + length, y + shift]);
    });
  }
  function glow(now) {
    fx.clearRect(0, 0, width, height);
    paths.forEach((path, i) => {
      const progress = Math.min(
        1,
        Math.max(0, (now - 530 - (i % 5) * 82) / 950),
      );
      if (!progress) return;
      const visible = path.at(-1) && path[0];
      const n = Math.round((path.length - 1) * progress);
      fx.save();
      fx.beginPath();
      for (let j = 0; j <= n; j++) {
        if (!path[j]) continue;
        if (!path[j - 1]) fx.moveTo(...path[j]);
        else fx.lineTo(...path[j]);
      }
      fx.strokeStyle = accent;
      fx.lineWidth = visible ? 1.4 : 1;
      fx.globalAlpha = visible ? 0.96 : 0.45;
      if (!visible) fx.setLineDash([3, 3]);
      fx.stroke();
      fx.restore();
      const pos =
        progress < 1
          ? n
          : Math.floor(
              (((now - 1480 - (i % 5) * 82) / 4400) % 1) * path.length,
            );
      const p = path[pos];
      if (!p) return;
      fx.beginPath();
      fx.arc(...p, 2.65, 0, 2 * PI);
      fx.fillStyle = accent;
      fx.strokeStyle = "#fff8ea";
      fx.lineWidth = 1.2;
      fx.fill();
      fx.stroke();
    });
    if (!marks[0].hidden) {
      const phase = (now % 2400) / 2400;
      fx.strokeStyle = accent;
      fx.globalAlpha = 1 - phase;
      fx.beginPath();
      fx.arc(
        parseFloat(marks[0].style.left),
        parseFloat(marks[0].style.top),
        8 + phase * 28,
        0,
        2 * PI,
      );
      fx.stroke();
      fx.globalAlpha = 1;
    }
  }
  function draw(now) {
    frame = 0;
    if (move) {
      const t = reduced.matches ? 1 : Math.min(1, (now - move.start) / 620);
      lng = move.lon + move.step * (1 - (1 - t) ** 3);
      dirty = true;
      if (t === 1) move = null;
    }
    if (dirty || (!paused && now - last > 30)) {
      if (dirty) paint();
      dirty = false;
      started ??= now - elapsed;
      if (!paused) elapsed = now - started;
      glow(elapsed);
      flight.draw(elapsed);
      last = now;
    }
    if (!paused || move) request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(() => {
    width = planet.clientWidth;
    height = planet.clientHeight;
    if (!width || !height) return;
    scale = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [ctx, fx]) {
      c.canvas.width = width * scale;
      c.canvas.height = height * scale;
      c.setTransform(scale, 0, 0, scale, 0, 0);
    }
    cx = width * 0.493;
    cy = height * 0.502;
    r = Math.min(width, height) * 0.358;
    dirty = true;
    request();
  });
  resize.observe(planet);
  function turn(step) {
    move = { start: performance.now(), lon: lng, step };
    request();
  }
  controls.querySelector(".west").onclick = () => turn(-55);
  controls.querySelector(".east").onclick = () => turn(55);
  controls.querySelector(".recenter").onclick = () => {
    tilt = 24;
    turn(initial - lng + 360 * Math.round((lng - initial) / 360));
  };
  const toggle = controls.querySelector(".motion");
  function updateToggle() {
    toggle.innerHTML = paused
      ? '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M4 2l9 6-9 6z"/></svg>'
      : icon("pause", 16);
    toggle.title = paused
      ? "航路のアニメーションを再生"
      : "航路のアニメーションを停止";
    toggle.setAttribute("aria-label", toggle.title);
  }
  toggle.onclick = () => {
    paused = !paused;
    if (paused) elapsed = Math.max(3900, elapsed);
    started = undefined;
    dirty = true;
    planet.closest(".voyage").classList.toggle("still", paused);
    updateToggle();
    request();
  };
  updateToggle();
  const hover = (event) => {
    if (reduced.matches || paused || drag || event.pointerType !== "mouse")
      return;
    const rect = planet.getBoundingClientRect();
    const px = (event.clientX - rect.left) / width - 0.5,
      py = (event.clientY - rect.top) / height - 0.5;
    planet.style.setProperty("--rx", -py * 10 + "deg");
    planet.style.setProperty("--ry", px * 10 + "deg");
    planet.style.setProperty("--glint", (px + 0.5) * 100 + "%");
  };
  planet.onpointermove = hover;
  planet.onpointerleave = () => {
    planet.style.removeProperty("--rx");
    planet.style.removeProperty("--ry");
    planet.style.removeProperty("--glint");
  };
  overlay.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    move = null;
    drag = { x: e.clientX, y: e.clientY, lng, tilt };
    overlay.setPointerCapture(e.pointerId);
  };
  overlay.onpointermove = (e) => {
    if (!drag || !overlay.hasPointerCapture(e.pointerId)) return;
    lng = drag.lng - ((e.clientX - drag.x) * 72) / r;
    if (e.pointerType !== "touch")
      tilt = Math.min(
        65,
        Math.max(-40, drag.tilt + ((e.clientY - drag.y) * 65) / r),
      );
    dirty = true;
    request();
  };
  overlay.onlostpointercapture = () => {
    drag = null;
  };
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    flight.stop();
  };
}
