// A folded-paper crane. Body coordinates are longitudinal, vertical and lateral.
// Each wing is a pleated sheet that rotates around a fold along the body.
function paperCrane(ctx, size, yaw, bank, flap, ink) {
  const { sin, cos } = Math;
  function project([x, y, z]) {
    const h = y * cos(bank) - z * sin(bank),
      d = z * cos(bank) + y * sin(bank);
    const depth = x * sin(yaw) + d * cos(yaw);
    const f = size / (1 - 0.075 * depth);
    return [(x * cos(yaw) - d * sin(yaw)) * f, (0.52 * depth - 0.85 * h) * f];
  }
  function facet(color, ...points) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...project(p));
    ctx.closePath();
    ctx.fillStyle = ink[color];
    ctx.fill();
    ctx.strokeStyle = ink[color];
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
  const keel = [0, -0.26, 0],
    crown = [0, 0.37, 0],
    shoulder = [0.38, 0.04, 0],
    rear = [-0.45, 0.01, 0];
  function wing(side) {
    const fold = [0, 0.04, side * 0.18],
      root = [0.35, 0.055, side * 0.13],
      heel = [-0.43, 0.04, side * 0.13];
    const tip = [
      -0.88,
      0.05 + 1.63 * sin(flap),
      side * (0.15 + 1.63 * cos(flap)),
    ];
    const ridge = [
      -0.25,
      0.22 + 0.53 * sin(flap),
      side * (0.15 + 0.53 * cos(flap)),
    ];
    facet(1, rear, heel, crown);
    facet(3, crown, fold, shoulder);
    facet(4, rear, crown, fold);
    facet(2, rear, heel, keel);
    facet(1, heel, keel, root);
    facet(0, keel, shoulder, root);
    facet(2, heel, root, fold);
    facet(flap > 0.25 ? 3 : 2, heel, tip, ridge);
    facet(4, heel, ridge, fold);
    facet(5, fold, ridge, root);
    facet(flap > 0.25 ? 5 : 4, root, ridge, tip);
  }
  wing(-1);
  const tail = [-1.48, 0.64, 0],
    neck = [1.03, 0.79, 0],
    beak = [1.29, 0.48, 0];
  facet(3, tail, keel, [-0.44, 0.12, 0]);
  facet(5, tail, [-0.44, 0.12, 0], [-0.22, 0.03, 0.06]);
  facet(2, keel, neck, shoulder);
  facet(4, shoulder, neck, [0.26, 0.02, 0.08]);
  facet(5, [0.21, 0.02, 0], [0.89, 0.72, 0], neck);
  facet(1, [0.89, 0.72, 0], neck, beak);
  facet(4, neck, beak, [1.13, 0.72, 0]);
  wing(1);
}

// The same clock drives the map and the flight. Use a smaller dirty rectangle
// once the bird is hovering. The canvas never intercepts a click or a swipe.
function craneFlight(planet) {
  const stage = planet.closest(".voyage"),
    canvas = stage.querySelector(".flight");
  const ctx = canvas.getContext("2d");
  if (!ctx) return { draw() {}, stop() {} };
  const ink = [
    "#761714",
    "#9f1b0a",
    "#bd2210",
    "#e03417",
    "#f7522a",
    "#ff8961",
  ];
  const { sin, cos, PI } = Math;
  let d, x, y, ratio, compact;
  const bounds = new ResizeObserver(() => {
    ratio = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(stage.clientWidth * ratio);
    canvas.height = Math.round(stage.clientHeight * ratio);
    d = planet.clientWidth;
    compact = stage.clientWidth < d * 1.75;
    x = planet.offsetLeft + d / 2;
    y = planet.offsetTop + d / 2;
    ctx.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
    draw(last);
  });
  bounds.observe(stage);
  bounds.observe(planet);
  const cubic = (t, a, b, c, d) =>
    a * (1 - t) ** 3 +
    3 * b * t * (1 - t) ** 2 +
    3 * c * t * t * (1 - t) +
    d * t * t * t;
  function position(t) {
    if (t < 0.53) {
      const u = t / 0.53;
      return [
        cubic(u, -1.95, -1.06, 0.86, 0.56),
        cubic(u, 0.66, -0.08, 0.69, -0.19),
        cubic(u, 0.115, 0.16, 0.053, 0.032),
      ];
    }
    const u = (t - 0.53) / 0.47;
    return [
      cubic(u, 0.56, 0.25, -0.77, compact ? -0.38 : -0.54),
      cubic(u, -0.19, -0.84, -0.39, compact ? 0.405 : 0.24),
      cubic(u, 0.032, 0.014, 0.055, compact ? 0.055 : 0.076),
    ];
  }
  let last = 4100;
  function draw(ms) {
    if (!d) return;
    if (last > 3700 && ms > 3700) ctx.clearRect(-d, 0, 0.85 * d, 0.62 * d);
    else
      ctx.clearRect(
        -x - 1,
        -y - 1,
        canvas.width / ratio + 2,
        canvas.height / ratio + 2,
      );
    last = ms;
    const t = Math.max(0, Math.min(1, (ms - 140) / 3160));
    const u = t * (2 - t);
    const [a, b, s] = position(u);
    const rest = Math.max(0, ms - 3300);
    const yaw =
      -0.43 -
      2 *
        PI *
        (0.5 - 0.5 * cos(Math.min(1, Math.max(0, (u - 0.38) / 0.62)) * PI));
    const flutter =
      0.29 + 0.72 * sin(PI * 8 * t) * (1 - t * t) + 0.14 * sin(rest / 810);
    ctx.save();
    if (u > 0.54 && u < 0.92) {
      // Occlusion by the rim on the far part of the orbit.
      ctx.beginPath();
      ctx.rect(-x, -y, canvas.width / ratio, canvas.height / ratio);
      ctx.arc(0, 0, d * 0.487, 0, PI * 2);
      ctx.clip("evenodd");
    }
    if (ms < 3700) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let j = 0; j < 48; j++) {
          const q = Math.max(0, u - j * 0.004);
          const [px, py] = position(q);
          ctx.lineTo(px * d, (py + i * 0.011 * sin(j / 15)) * d);
        }
        ctx.globalAlpha = Math.min(0.65, Math.max(0, (3400 - ms) / 800));
        ctx.lineWidth = (1 - i * 0.28) * 1.2;
        ctx.strokeStyle = i === 0 ? "#df3e17" : "#cb8a3d";
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.translate(a * d, (b - 0.012 * sin(rest / 820)) * d);
    const size = d * s;
    ctx.save();
    ctx.scale(1, 0.36);
    const shade = ctx.createRadialGradient(
      0,
      size * 2.6,
      0,
      0,
      size * 2.6,
      1.7 * size,
    );
    shade.addColorStop(0, "#4b261438");
    shade.addColorStop(1, "#4b261400");
    ctx.fillStyle = shade;
    ctx.fillRect(-2 * size, 0, 4 * size, 5 * size);
    ctx.restore();
    paperCrane(ctx, size, yaw, 0.19 + 0.45 * sin(u * PI * 2), flutter, ink);
    ctx.restore();
  }
  return { draw, stop: () => bounds.disconnect() };
}
