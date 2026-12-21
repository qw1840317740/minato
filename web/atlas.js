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
  const subtitle = tea ? "世界の一杯へ" : "世界の食卓へ";
  root.innerHTML = `
    <div class="voyage">
      <div class="dispatch">
        <div class="kicker">${icon("compass", 17)} EXPORT INTELLIGENCE</div>
        <h1>${tea ? "八女抹茶" : "有田焼"}を、<br>${subtitle}<em>。</em></h1>
        <p>${markets.size}か国・地域の${data.leads.length}社から、取引先を選定。<br>仕入れの根拠を確認し、英文提案まで。</p>
        <div class="launch">
          ${btn("home", "企業リストを見る" + arrow, null, "start")}
          ${btn("product", "商材を切り替える" + icon("down", 14), null, "change")}
        </div>
        <div class="ticker"></div>
      </div>
      <div class="planet">
        <canvas aria-hidden="true"></canvas>
        <div class="locations"></div>
        <div class="steer">
          <button type="button" class="west" aria-label="西へ回転">${icon("back", 16)}</button>
          <button type="button" class="recenter" aria-label="初期位置に戻す" title="表示を戻す">${icon("target", 16)}</button>
          <button type="button" class="east" aria-label="東へ回転">${icon("next", 16)}</button>
          <button type="button" class="motion"></button>
        </div>
      </div>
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
          <span class="fit" aria-label="適合度 ${lead.ai.score}" style="--score:${lead.ai.score}%">${lead.ai.score}</span>
          ${icon("next", 16)}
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
    `<span class="port source"><i></i><span>${product.place.toUpperCase()}</span></span>` +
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
  const overlay = document.createElement("canvas");
  overlay.setAttribute("aria-hidden", "true");
  sphere.after(overlay);
  const fx = overlay.getContext("2d");
  const { sin, cos, PI, sqrt } = Math,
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
  let lng = initial,
    tilt = 24,
    drag,
    move,
    paused = reduced.matches;
  const accent = tea ? "#c2ff90" : "#ff8757";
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
        height = 1 + sin(t * PI) * angle * 0.18;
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
    function circle(x, y, size, color) {
      ctx.beginPath();
      ctx.arc(x, y, size, 0, PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function gradient(x, y, a, b, colors) {
      const g = ctx.createRadialGradient(x, y, a, x, y, b);
      for (const [pos, c] of colors) g.addColorStop(pos, c);
      return g;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    // Faint stars, orbit traces and a graduated atmospheric rim.
    let seed = 572;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 440; i++) {
      ctx.globalAlpha = 0.1 + rand() * 0.58;
      circle(rand() * width, rand() * height, 0.3 + rand() * 0.6, "#b4d8ff");
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#8ab2ff38";
    ctx.lineWidth = 0.8;
    for (const [a, b, roll] of [
      [1.45, 0.75, -0.46],
      [1.35, 0.5, -0.46],
      [1.09, 1.09, 0],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * a, r * b, roll, 0, 2 * PI);
      ctx.stroke();
    }
    ctx.strokeStyle = "#add5ff65";
    for (let i = 0; i < 180; i++) {
      const a = (i * PI) / 90;
      ctx.beginPath();
      ctx.moveTo(cx + cos(a) * r * 1.08, cy + sin(a) * r * 1.08);
      const m = r * (i % 5 === 0 ? 1.106 : 1.09);
      ctx.lineTo(cx + cos(a) * m, cy + sin(a) * m);
      ctx.stroke();
    }
    circle(
      cx,
      cy,
      1.6 * r,
      gradient(cx, cy, r * 0.998, r * 1.6, [
        [0, "#63cdffed"],
        [0.022, "#2f87ffbf"],
        [0.12, "#195cda75"],
        [0.5, "#174eaa25"],
        [1, "#12449600"],
      ]),
    );
    circle(
      cx,
      cy,
      r,
      gradient(cx - r * 0.38, cy - r * 0.7, 0, 1.73 * r, [
        [0, "#154ba3"],
        [0.3, "#0e3376"],
        [0.59, "#0b1e47"],
        [0.85, "#071029"],
        [1, "#020816"],
      ]),
    );
    // Latitude and longitude are on the same sphere as the terrain.
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = "#86c4ff33";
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
    const dot = Math.max(0.85, r * 0.0056);
    const inks = [
      "#2c58a3",
      "#376abb",
      "#4281d6",
      "#5398ed",
      "#7db9ff",
      "#a4d9ff",
      "#ccedff",
      "#f3fbff",
    ];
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
          const l = 2.6 - 2.7 * v - u + rand() * 1.9 + (rim ? 1 : 0);
          const size = Math.max(
            0.65,
            dot * (0.5 + z * 0.5) * (rand() * 0.34 + 0.8),
          );
          blocks[Math.min(7, Math.max(0, Math.floor(l)))].rect(
            x - size / 2,
            py - size / 2,
            size,
            size,
          );
        }
      }
    }
    blocks.forEach((p, i) => {
      ctx.fillStyle = inks[i];
      ctx.fill(p);
    });
    circle(
      cx,
      cy,
      r,
      gradient(cx, cy, 0, r, [
        [0, "#376aff00"],
        [0.72, "#376aff00"],
        [0.93, "#2181ff24"],
        [0.99, "#69d8ff65"],
        [1, "#b5eeffff"],
      ]),
    );
    const sunX = cx - r * 0.57,
      sunY = cy - r * 0.82;
    ctx.globalCompositeOperation = "lighter";
    circle(
      sunX,
      sunY,
      0.56 * r,
      gradient(sunX, sunY, 0, r * 0.56, [
        [0, "#ffdab9"],
        [0.07, "#ff895cce"],
        [0.25, "#ff6c534a"],
        [1, "#ff602000"],
      ]),
    );
    ctx.restore();
    // Raised great-circle paths remain visible past the rim until occulted.
    paths = legs.map((leg, i) => {
      const path = leg
        .map(project)
        .map(([x, y, z]) =>
          z < 0 && Math.hypot(x - cx, y - cy) < r ? null : [x, y],
        );
      ctx.save();
      ctx.beginPath();
      path.forEach((p, j) => {
        if (!p) return;
        if (path[j - 1]) ctx.lineTo(...p);
        else ctx.moveTo(...p);
      });
      ctx.strokeStyle = i % 2 === 0 ? accent : "#ffe1b8";
      ctx.lineWidth = 1.2;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 6;
      ctx.globalAlpha = path.at(-1) && path[0]?.length ? 0.95 : 0.51;
      ctx.stroke();
      ctx.restore();
      return path;
    });
    const boxes = [];
    marks.forEach((mark, i) => {
      const [x, y, z] = project(places[i]);
      mark.hidden = z < 0.04;
      if (mark.hidden) return;
      mark.style.left = x + "px";
      mark.style.top = y + "px";
      // Compact neighbouring labels when rotating across Western Europe.
      const dir = x > cx ? 1 : -1;
      const side = x + dir * 102 > width || x + dir * 102 < 0 ? -dir : dir;
      mark.classList.toggle("leftward", side < 0);
      const bx = x + side * 62;
      const collides = (dy) =>
        boxes.some(
          ([px, py]) => Math.abs(bx - px) < 104 && Math.abs(y + dy - py) < 30,
        );
      const shift = [0, 12, -12, 24, -24].find((dy) => !collides(dy));
      mark.classList.toggle("compact", shift === undefined);
      mark.style.setProperty("--shift", (shift || 0) + "px");
      if (shift !== undefined) boxes.push([bx, y + shift]);
    });
  }
  function glow(now) {
    fx.clearRect(0, 0, width, height);
    fx.shadowBlur = 9;
    fx.shadowColor = accent;
    paths.forEach((path, i) => {
      const pos = Math.floor(((now / 3400 + i * 0.37) % 1) * path.length);
      for (let j = 12; j >= 0; j--) {
        const p = path[pos - j];
        if (!p) continue;
        fx.fillStyle = j === 0 ? "white" : accent;
        fx.globalAlpha = j === 0 ? 1 : (1 - j / 12) * 0.65;
        fx.beginPath();
        fx.arc(...p, j === 0 ? 2.4 : 1.3, 0, PI * 2);
        fx.fill();
      }
    });
    fx.globalAlpha = 1;
    fx.shadowBlur = 0;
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
      glow(paused ? 1450 : now);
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
    cx = width * 0.5;
    cy = height * 0.49;
    r = Math.min(width * 0.395, height * 0.424);
    dirty = true;
    request();
  });
  resize.observe(planet);
  function turn(step) {
    move = { start: performance.now(), lon: lng, step };
    request();
  }
  planet.querySelector(".west").onclick = () => turn(-55);
  planet.querySelector(".east").onclick = () => turn(55);
  planet.querySelector(".recenter").onclick = () => {
    tilt = 24;
    turn(initial - lng + 360 * Math.round((lng - initial) / 360));
  };
  const toggle = planet.querySelector(".motion");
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
    updateToggle();
    request();
  };
  updateToggle();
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
  };
}
