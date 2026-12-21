// Edit classroom examples and startup values in presets.mjs.
/* ------------------------------------------------------------------ *
 * Setup and state
 * ------------------------------------------------------------------ */
const byId = id => document.getElementById(id);
const canvas = byId('canvas');
const ctx = canvas.getContext('2d');

let seeds = [];   // initial conditions added by clicking
let scene;        // Geometry shared with the TikZ exporter
let box;          // plot geometry from the last draw(), used for click handling
const ids = ['a', 'b', 'c', 'd'];

// Matrix entries from the form; blank fields become NaN
function matrix() {
  return ids.map(id => byId(id).value.trim() === '' ? NaN : Number(byId(id).value));
}

/* ------------------------------------------------------------------ *
 * Classification of the equilibrium at the origin
 * ------------------------------------------------------------------ */
function info([a, b, c, d]) {
  const t = a + d;                          // trace
  const det = a * d - b * c;                // determinant
  const disc = (a - d) ** 2 + 4 * b * c;    // discriminant of the characteristic polynomial
  const eps = 1e-9 * Math.max(1, a * a, b * b, c * c, d * d);
  let kind;

  if (Math.abs(det) < eps) {
    // A nonzero singular 2x2 matrix has a line of equilibrium points.
    kind = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) < 1e-10
      ? 'Entire plane of equilibria'
      : 'Line of equilibria';
  } else if (det < 0) {
    kind = 'Saddle';
  } else if (disc < -eps) {
    kind = Math.abs(t) < 1e-9 ? 'Center' : t < 0 ? 'Stable spiral' : 'Unstable spiral';
  } else if (Math.abs(disc) <= eps) {
    // Repeated eigenvalue: a scalar matrix is a star; otherwise defective.
    kind = Math.abs(a - d) < Math.sqrt(eps) && Math.abs(b) < Math.sqrt(eps) && Math.abs(c) < Math.sqrt(eps)
      ? 'Star'
      : 'Degenerate node';
  } else {
    kind = t < 0 ? 'Stable node' : 'Unstable node';
  }

  const fmt = x => Math.abs(x) < 1e-10 ? '0' : Number(x.toPrecision(4)).toString();
  return { t, det, disc, kind, fmt };
}


/* Brief teaching guide for the current matrix, including custom entries. */
function portraitExplanation(A, meta, eig) {
  const {kind, t, fmt} = meta;
  const values = eig
    ? 'The current eigenvalues are ' + fmt(eig[0]) + ' and ' + fmt(eig[1]) + '. '
    : 'The current eigenvalues are ' + fmt(t / 2) + ' ± ' + fmt(Math.sqrt(-meta.disc) / 2) + 'i. ';
  const stability = t < 0
    ? 'In this example, the origin is asymptotically stable: trajectories approach it as time increases.'
    : 'In this example, the origin is unstable: nonzero trajectories move away as time increases.';

  switch (kind) {
    case 'Stable node':
    case 'Unstable node':
      return 'Nodes with distinct eigenvalues occur when both eigenvalues are real and have the same sign. Negative eigenvalues give a stable node; positive eigenvalues give an unstable node. ' + values + stability;
    case 'Saddle':
      return 'Saddles occur when the eigenvalues are real and have opposite signs. Solutions approach the origin along the eigendirection for the negative eigenvalue and move away along the eigendirection for the positive eigenvalue. Every saddle is unstable. ' + values;
    case 'Center':
      return 'Centers occur when the eigenvalues are a nonzero purely imaginary conjugate pair. Nonzero trajectories form closed ellipses around the origin. The origin is stable, but not asymptotically stable: nearby solutions stay nearby without approaching it. ' + values;
    case 'Stable spiral':
    case 'Unstable spiral':
      return 'Spirals occur when the eigenvalues are a complex conjugate pair with nonzero real part. A negative real part gives an inward, stable spiral; a positive real part gives an outward, unstable spiral. ' + values + stability;
    case 'Star':
      return 'Star nodes occur when there is a repeated nonzero real eigenvalue and two independent eigenvectors. Every direction is an eigendirection, so trajectories lie on straight rays. A negative eigenvalue gives a stable star; a positive eigenvalue gives an unstable star. ' + values + stability;
    case 'Degenerate node':
      return 'Degenerate nodes occur when there is a repeated nonzero real eigenvalue but only one independent eigenvector. One line is an eigendirection; other trajectories curve and become tangent to that line near the origin. A negative eigenvalue gives a stable node; a positive eigenvalue gives an unstable node. ' + values + stability;
    case 'Entire plane of equilibria':
      return 'For the zero matrix, both eigenvalues are zero and every point is an equilibrium. All solutions remain at their initial points. Each equilibrium is stable, but not asymptotically stable.';
    case 'Line of equilibria':
      if (Math.abs(t) < 1e-10) {
        return 'This nonzero matrix has two zero eigenvalues and a line of equilibrium points given by Ax = 0. Other trajectories are straight lines parallel to that line and drift along it. Individual equilibria are unstable. ' + values;
      }
      return 'One zero eigenvalue and one nonzero eigenvalue give a line of equilibria, Ax = 0. The sign of the nonzero eigenvalue determines whether trajectories approach or move away from this line. ' + values +
        (t < 0 ? 'Here trajectories approach the line. Each equilibrium is stable, but not asymptotically stable, since nearby solutions can approach a different point on the line.' : 'Here trajectories move away from the line, so its equilibria are unstable.');
    default:
      return values;
  }
}

/* ------------------------------------------------------------------ *
 * Main draw: grid, eigendirections, direction field, trajectories
 * ------------------------------------------------------------------ */
function draw() {
  // ---- Read and validate the matrix and sliders ----
  const A = matrix();
  if (A.some(x => !Number.isFinite(x) || Math.abs(x) > 1e6)) {
    scene = undefined;
    byId('portrait-help').textContent = 'Enter a valid matrix to see its eigenvalue conditions and phase-portrait behavior.';
    byId('error').textContent = 'Enter four finite matrix entries between −1,000,000 and 1,000,000.';
    return;
  }
  const L = Number(byId('L').value);
  const h = Number(byId('h').value);
  if (!Number.isFinite(L) || L < 0.1 || L > 15 ||
      !Number.isFinite(h) || h < 0.1 || h > 5 ||
      Math.ceil(2 * L / h + 1) ** 2 > 12000) {
    scene = undefined;
    byId('error').textContent =
      'Choose a window half-width from 0.1 to 15 and spacing from 0.1 to 5 (at most 12000 arrows).';
    return;
  }

  byId('error').textContent = '';
  const [a, b, c, d] = A;
  byId('lv').textContent = L;
  byId('hv').textContent = h;

  // ---- Canvas setup ----
  const rect = canvas.getBoundingClientRect();
  const W = rect.width;
  const H = rect.height;
  const dpr = devicePixelRatio || 1;

  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // Pixels per unit, and the pixel position of the origin
  const s = (Math.min(W, H) - 2 * (figureStyle.axisFontSize + 14)) / (2 * L);
  const cx = W / 2;
  const cy = H / 2;
  box = { s, cx, cy, L };

  // Collect the same geometry for the on-screen plot and TikZ.
  scene = {
    filename: 'linear-systems',
    labels: ['x', 'y'],
    bounds: [-L, L, -L, L],
    expressions: [a + '*x+(' + b + ')*y', c + '*x+(' + d + ')*y'],
    field: [], curves: [], nullclines: [], eigendirections: [],
    seeds: seeds.map(v => v.slice()),
    pi: false,
  };

  // Math coordinates -> canvas pixels
  const p = (x, y) => [cx + x * s, cy - y * s];

  function line(x, y, X, Y, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...p(x, y));
    ctx.lineTo(...p(X, Y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // Arrow from (x, y) to (x + u, y + v)
  function arrow(x, y, u, v, color, width = 1.5) {
    const [px, py] = p(x, y);
    const [qx, qy] = p(x + u, y + v);
    const ang = Math.atan2(qy - py, qx - px);
    const len = Math.hypot(qx - px, qy - py);
    if (len < 0.1) return;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(qx, qy);
    ctx.stroke();

    const z = Math.min(5, len * .4);
    ctx.beginPath();
    ctx.moveTo(qx, qy);
    ctx.lineTo(qx - z * Math.cos(ang - .5), qy - z * Math.sin(ang - .5));
    ctx.lineTo(qx - z * Math.cos(ang + .5), qy - z * Math.sin(ang + .5));
    ctx.fill();
  }

  // ---- Grid, axes, and labels ----
  const labels = plotLabels(ctx);
  const target = 2 * L / 8;
  const tickBase = 10 ** Math.floor(Math.log10(target));
  const tickStep = [1, 2, 5, 10].find(n => n * tickBase >= target) * tickBase;
  for (let tick = Math.ceil(-L / tickStep); tick <= Math.floor(L / tickStep + 1e-9); tick++) {
    const j = Number((tick * tickStep).toPrecision(6));
    if (ToolUI.grid()) line(j, -L, j, L, figureStyle.gridColor, figureStyle.gridLineWidth);
    if (ToolUI.grid()) line(-L, j, L, j, figureStyle.gridColor, figureStyle.gridLineWidth);
    if (j) {
      labels.x(j, cx + j * s, cy);
      labels.y(j, cx, cy - j * s);
    }
  }
  line(-L, 0, L, 0, figureStyle.axisLineColor, figureStyle.axisLineWidth);
  line(0, -L, 0, L, figureStyle.axisLineColor, figureStyle.axisLineWidth);

  labels.title('x', cx + L * s + 16, cy);
  labels.title('y', cx, cy - L * s - 16);

  // ---- Classification and eigenvalue readout ----
  const meta = info(A);
  scene.isolated = Math.abs(meta.det) > 1e-12 * Math.max(1, ...A.map(x=>x*x));
  byId('kind').textContent = meta.kind;

  const eig = meta.disc >= 0
    ? [(meta.t + Math.sqrt(meta.disc)) / 2, (meta.t - Math.sqrt(meta.disc)) / 2]
    : null;
  byId('eig').textContent = eig
    ? 'λ₁ = ' + meta.fmt(eig[0]) + '     λ₂ = ' + meta.fmt(eig[1])
    : 'λ = ' + meta.fmt(meta.t / 2) + ' ± ' + meta.fmt(Math.sqrt(-meta.disc) / 2) + 'i';

  byId('portrait-help').textContent = portraitExplanation(A, meta, eig);

  // Everything below is clipped to the plot area
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - L * s, cy - L * s, 2 * L * s, 2 * L * s);
  ctx.clip();

  // ---- Real eigendirections (dashed lines) ----
  if (byId('eigen').checked && eig) {
    for (const lam of eig) {
      // Pick the better-conditioned of the two eigenvector formulas
      let v = Math.abs(b) + Math.abs(lam - a) > Math.abs(lam - d) + Math.abs(c)
        ? [b, lam - a]
        : [lam - d, c];
      const norm = Math.hypot(...v);
      if (norm > 1e-12) {
        v = v.map(x => x / norm);
        scene.eigendirections.push([[-v[0]*L*3,-v[1]*L*3],[v[0]*L*3,v[1]*L*3]]);
        ctx.setLineDash([6, 5]);
        line(-v[0] * L * 3, -v[1] * L * 3, v[0] * L * 3, v[1] * L * 3, '#99af72', 1.5);
        ctx.setLineDash([]);
      }
    }
  }

  // ---- Direction field ----
  // Largest vector length on the grid (used to scale arrows when not normalized)
  let maxM = 0;
  for (let x = -L; x <= L + 1e-8; x += h) {
    for (let y = -L; y <= L + 1e-8; y += h) {
      maxM = Math.max(maxM, Math.hypot(a * x + b * y, c * x + d * y));
    }
  }

  for (let x = -L; x <= L + 1e-8; x += h) {
    for (let y = -L; y <= L + 1e-8; y += h) {
      const u = a * x + b * y;
      const v = c * x + d * y;
      const m = Math.hypot(u, v);
      if (m > 1e-12 && ToolUI.field()) {
        const scale = .65 * h / (byId('normalized').checked ? m : maxM);
        scene.field.push([[x-u*scale/2,y-v*scale/2],[x+u*scale/2,y+v*scale/2]]);
        arrow(x-u*scale/2, y-v*scale/2, u * scale, v * scale, ToolUI.color(m,0,maxM));
      }
    }
  }

  ToolUI.legend(0,maxM);

  // ---- Trajectories (fixed-step RK4 for x' = Ax) ----
  const f = ([x, y]) => [a * x + b * y, c * x + d * y];
  const add = (v, k, factor) => v.map((q, i) => q + factor * k[i]);
  const dt = .025 / Math.max(1, Math.abs(a) + Math.abs(b), Math.abs(c) + Math.abs(d));

  function step(v, t) {
    const k1 = f(v);
    const k2 = f(add(v, k1, t / 2));
    const k3 = f(add(v, k2, t / 2));
    const k4 = f(add(v, k3, t));
    return v.map((q, i) => q + t * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6);
  }

  for (const seed of seeds) {
    for (const sign of [-1, 1]) {            // backward, then forward in time
      const curve = { points: [seed.slice()], sign };
      scene.curves.push(curve);
      let v = [...seed];
      ctx.beginPath();
      ctx.moveTo(...p(...v));
      ctx.strokeStyle = '#397fab';
      ctx.lineWidth = 2;

      for (let i = 0; i < 5000; i++) {
        const next = step(v, dt * sign);
        if (!next.every(Number.isFinite) || Math.max(...next.map(Math.abs)) > L * 1.1) break;
        curve.points.push(next.slice());
        ctx.lineTo(...p(...next));
        if (Math.hypot(next[0] - v[0], next[1] - v[1]) < 1e-8) break;
        v = next;
      }
      ctx.stroke();
    }

    // Dot at the initial condition
    ctx.fillStyle = '#397fab';
    ctx.beginPath();
    ctx.arc(...p(...seed), 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Forward-time arrowhead, 30 steps along the trajectory
    let v = seed;
    for (let i = 0; i < 30; i++) v = step(v, dt);
    const vel = f(v);
    const n = Math.hypot(...vel);
    if (n > 1e-8) arrow(...v, vel[0] / n * 10 / s, vel[1] / n * 10 / s, '#397fab', 2);
  }

  ctx.restore();

  // Origin marker
  ctx.fillStyle = '#365b4b';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

/* ------------------------------------------------------------------ *
 * Examples and initial conditions
 * ------------------------------------------------------------------ */

// The shared menu fills the matrix entries before requesting a new plot.
function loadPreset() {
  seeds = [];
  draw();
}

for (const id of ids) {
  byId(id).addEventListener('input', () => {
    byId('preset').value = 'custom';
    byId('preset-description').hidden = true;
    draw();
  });
}

for (const id of ['h', 'L', 'normalized', 'eigen']) {
  byId(id).addEventListener('input', draw);
}
byId('show-grid').onchange = draw;
byId('show-field').onchange = draw;

function addSeed(x, y) {
  if (seeds.length >= 30) {
    byId('error').textContent = 'Clear solutions before adding more than 30 initial conditions.';
    return;
  }
  seeds.push([x, y]);
  draw();
}

byId('clear').onclick = () => {
  seeds = [];
  draw();
};

byId('add').onclick = () => {
  const inputs = [byId('x0').value.trim(), byId('y0').value.trim()];
  const [x, y] = inputs.map(Number);
  if (inputs.includes('') || ![x, y].every(Number.isFinite) ||
      Math.max(Math.abs(x), Math.abs(y)) > Number(byId('L').value)) {
    byId('error').textContent = 'Enter an initial condition inside the window.';
    return;
  }
  addSeed(x, y);
};

// Convert a canvas click back to coordinates in the phase plane.
canvas.onclick = event => {
  if (!box) return;
  const rect = canvas.getBoundingClientRect();
  const { cx, cy, s, L } = box;
  const x = (event.clientX - rect.left - cx) / s;
  const y = -(event.clientY - rect.top - cy) / s;
  if (Math.abs(x) <= L && Math.abs(y) <= L) addSeed(x, y);
};

new ResizeObserver(draw).observe(canvas);
