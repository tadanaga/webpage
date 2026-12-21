// Edit classroom examples and startup values in presets.mjs.
'use strict';

/* ------------------------------------------------------------------ *
 * Setup and state
 * ------------------------------------------------------------------ */
const byId = id => document.getElementById(id);
const ids = ['omega', 'gamma', 'theta0', 'thetaDot0', 'duration'];

let simulation;       // { p, data, step } from the last successful apply()
let time = 0;         // current simulation time (s)
let playing = false;
let last = 0;         // timestamp of the previous animation frame
let scene;
let phaseView;        // phase-plane chart geometry, used for click-to-set-initial-condition

/* ------------------------------------------------------------------ *
 * Numerics
 * Pendulum: theta'' + gamma * theta' + omega^2 * sin(theta) = 0.
 * The first-order state is v = [theta, thetaDot]; omega is the natural
 * angular frequency, not the angular-velocity state.
 * ------------------------------------------------------------------ */

// One classical Runge-Kutta step
function rk4(v, dt, p) {
  const F = ([x, y]) => [y, -p.gamma * y - p.omega ** 2 * Math.sin(x)];
  const add = (a, b, s) => a.map((q, i) => q + s * b[i]);
  const a = F(v);
  const b = F(add(v, a, dt / 2));
  const c = F(add(v, b, dt / 2));
  const d = F(add(v, c, dt));
  return v.map((q, i) => q + dt * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6);
}

// Integrate the whole motion up front; rows are [t, theta, omega]
function solve(p) {
  const rate = Math.max(p.omega, p.gamma);
  const dt = Math.min(.01, .1 / Math.max(1, rate));
  const n = Math.ceil(p.duration / dt);

  if (n > 300000) {
    throw Error('These parameters require too many integration steps. Reduce γ, ω, or the simulation duration.');
  }

  const step = p.duration / n;
  const data = [[0, p.theta0, p.thetaDot0]];
  let v = [p.theta0, p.thetaDot0];

  for (let i = 1; i <= n; i++) {
    v = rk4(v, step, p);
    if (!v.every(Number.isFinite)) throw Error('Unable to integrate this parameter combination.');
    data.push([i * step, ...v]);
  }
  return { p, data, step };
}

// State at the current time, linearly interpolated: [t, theta, omega]
function current() {
  const { data, step } = simulation;
  const i = Math.min(data.length - 2, Math.floor(time / step));
  const f = Math.min(1, (time - data[i][0]) / step);
  return [time, ...[1, 2].map(k => data[i][k] + f * (data[i + 1][k] - data[i][k]))];
}

/* ------------------------------------------------------------------ *
 * Read and validate the form
 * ------------------------------------------------------------------ */
function pause() {
  playing = false;
  byId('play').textContent = 'Play';
}

function apply() {
  try {
    const p = Object.fromEntries(ids.map(id => [id, Number(byId(id).value)]));

    for (const id of ids) {
      const el = byId(id);
      if (
        el.value.trim() === '' ||
        !Number.isFinite(p[id]) ||
        p[id] < Number(el.min) ||
        p[id] > Number(el.max)
      ) {
        throw Error('Enter a valid value for ' + id + '.');
      }
    }

    const next = solve(p);
    simulation = next;
    pause();
    time = 0;
    byId('seek').max = p.duration;
    byId('error').textContent = '';

    // Damping regime of the linearization about the downward equilibrium
    const ratio = p.gamma / (2 * p.omega);
    byId('regime').textContent =
      ratio === 0 ? 'Undamped'
      : Math.abs(ratio - 1) < 1e-7 ? 'Critical damping (linearized)'
      : ratio < 1 ? 'Underdamped (linearized)'
      : 'Overdamped (linearized)';

    draw();
  } catch (e) {
    byId('error').textContent = e.message;
  }
}

/* ------------------------------------------------------------------ *
 * Drawing helpers
 * ------------------------------------------------------------------ */

// Size a canvas for the device pixel ratio and return its 2D context
function surface(id) {
  const canvas = byId(id);
  const r = canvas.getBoundingClientRect();
  const dpr = devicePixelRatio || 1;
  canvas.width = r.width * dpr;
  canvas.height = r.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W: r.width, H: r.height };
}

// Draw grid, axes, and labels; leaves the context clipped to the plot area
// (callers must call ctx.restore() when done). Returns the chart geometry.
function chart(id, bounds, xLabel, yLabel, pi = false) {
  const { ctx, W, H } = surface(id);
  const [a, b, c, d] = bounds;
  const { left, top, w, h } = plotFrame(W, H - figureStyle.axisFontSize - 6, bounds, false);
  const p = (x, y) => [left + (x - a) / (b - a) * w, top + (d - y) / (d - c) * h];

  const labels = plotLabels(ctx);

  function line(x, y, X, Y, color, width) {
    ctx.beginPath();
    ctx.moveTo(...p(x, y));
    ctx.lineTo(...p(X, Y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  const nice = z => {
    const k = 10 ** Math.floor(Math.log10(z));
    return [1, 2, 5, 10].find(n => n * k >= z) * k;
  };
  const dx = pi
    ? Math.PI * Math.max(1, Math.ceil((b - a) / (8 * Math.PI)))
    : nice((b - a) / 6);
  const dy = nice((d - c) / 6);

  for (let x = Math.ceil(a / dx) * dx; x <= b + 1e-9; x += dx) {
    if (ToolUI.grid()) line(x, c, x, d, figureStyle.gridColor, figureStyle.gridLineWidth);
    const n = Math.round(x / Math.PI);
    labels.x(
      pi ? (n === 0 ? '0' : n === 1 ? 'π' : n === -1 ? '−π' : n + 'π') : Number(x.toPrecision(3)),
      p(x, c)[0],
      top + h
    );
  }

  for (let y = Math.ceil(c / dy) * dy; y <= d + 1e-9; y += dy) {
    if (ToolUI.grid()) line(a, y, b, y, figureStyle.gridColor, figureStyle.gridLineWidth);
    labels.y(Number(y.toPrecision(3)), left, p(a, y)[1]);
  }

  if (c <= 0 && d >= 0) line(a, 0, b, 0, figureStyle.axisLineColor, figureStyle.axisLineWidth);
  if (a <= 0 && b >= 0) line(0, c, 0, d, figureStyle.axisLineColor, figureStyle.axisLineWidth);
  labels.title(xLabel, W - 4, H - figureStyle.axisFontSize / 2 - 3, 'right');
  labels.title(yLabel, 4, top / 2, 'left');

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, w, h);
  ctx.clip();

  return { ctx, p, left, top, w, h, bounds };
}

// Filled or hollow dot at data coordinates (x, y)
function dot(q, x, y, color, r = 4, fill = true) {
  q.ctx.beginPath();
  q.ctx.arc(...q.p(x, y), r, 0, 2 * Math.PI);
  q.ctx.fillStyle = color;
  q.ctx.strokeStyle = color;
  q.ctx.lineWidth = 1.5;
  if (fill) q.ctx.fill();
  else q.ctx.stroke();
}

// Both canvases and the TikZ export show the same portion of the motion.
function visibleRows(now) {
  const { data, step } = simulation;
  if (!byId('reveal').checked) return data;
  const end = Math.min(data.length - 1, Math.floor(time / step));
  return [...data.slice(0, end + 1), now];
}

// Each row stores [time, angle, angular velocity].
function curve(q, rows, ix, iy, color) {
  q.ctx.beginPath();
  q.ctx.moveTo(...q.p(rows[0][ix], rows[0][iy]));
  for (let i = 1; i < rows.length; i++) {
    q.ctx.lineTo(...q.p(rows[i][ix], rows[i][iy]));
  }
  q.ctx.strokeStyle = color;
  q.ctx.lineWidth = 2;
  q.ctx.stroke();
}

function drawPhaseField(q, parameters, spacing) {
  const { ctx, w, h, bounds: [xmin, xmax, ymin, ymax] } = q;
  const { gamma, omega } = parameters;
  const width = xmax - xmin;
  const height = ymax - ymin;

  // Limit the number of samples when the pendulum completes many rotations.
  const step = Math.max(spacing, width / 160, height / 160);
  const samples = [];
  let maxSpeed = 0;
  for (let i = Math.ceil(xmin / step); i <= Math.floor(xmax / step); i++) {
    for (let j = Math.ceil(ymin / step); j <= Math.floor(ymax / step); j++) {
      const x = i * step;
      const y = j * step;
      const u = y;
      const v = -gamma * y - omega ** 2 * Math.sin(x);
      const speed = Math.hypot(u, v);
      samples.push({ x, y, u, v, speed });
      maxSpeed = Math.max(maxSpeed, speed);
    }
  }
  ToolUI.legend(0, maxSpeed);
  if (!byId('field').checked) return;

  const length = 0.65 * Math.min(step * w / width, step * h / height);
  const head = Math.min(4, length * 0.35);
  for (const { x, y, u, v, speed } of samples) {
    // Normalize in pixels so all arrows have the same visible length.
    const U = u * w / width;
    const V = v * h / height;
    const norm = Math.hypot(U, V);
    if (norm < 1e-9) continue;

    // TikZ uses mathematical coordinates. Canvas y increases downward.
    const dx = U / norm * length * width / w;
    const dy = V / norm * length * height / h;
    scene.field.push([[x - dx / 2, y - dy / 2], [x + dx / 2, y + dy / 2]]);

    const [px, py] = q.p(x, y);
    const ux = U / norm;
    const uy = -V / norm;
    const ex = px + ux * length / 2;
    const ey = py + uy * length / 2;
    ctx.strokeStyle = ToolUI.color(speed, 0, maxSpeed);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px - ux * length / 2, py - uy * length / 2);
    ctx.lineTo(ex, ey);
    ctx.moveTo(ex - ux * head - uy * head / 2, ey - uy * head + ux * head / 2);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex - ux * head + uy * head / 2, ey - uy * head - ux * head / 2);
    ctx.stroke();
  }
}

/* ------------------------------------------------------------------ *
 * Main draw: phase plane, angle vs. time, pendulum, readouts
 * ------------------------------------------------------------------ */
function draw() {
  if (!simulation) return;

  const { p, data } = simulation;
  const now = current();

  // Axis ranges: at least [-3π, 3π] x [-8, 8], widened to fit the solution
  let xmin = -3 * Math.PI, xmax = 3 * Math.PI, vmax = 8;
  let amin = Infinity, amax = -Infinity;
  for (const row of data) {
    xmin = Math.min(xmin, row[1] - .3);
    xmax = Math.max(xmax, row[1] + .3);
    vmax = Math.max(vmax, Math.abs(row[2]) * 1.1);
    amin = Math.min(amin, row[1]);
    amax = Math.max(amax, row[1]);
  }

  // ---- Phase plane ----
  const q = chart('phase', [xmin, xmax, -vmax, vmax], 'θ', 'θ′', true);
  phaseView = { ...q };

  const spacing = Number(byId('h').value);
  if (!Number.isFinite(spacing) || spacing < 0.2 || spacing > 5) {
    byId('error').textContent = 'Choose grid spacing from 0.2 to 5.';
    q.ctx.restore();
    return;
  }

  const rows = visibleRows(now);
  scene = {
    title: 'Pendulum Simulator',
    filename: 'pendulum-phase-plane',
    bounds: q.bounds,
    expressions: ['thetaDot', '-gamma*thetaDot-omega^2*sin(theta)'],
    labels: ['\\theta', "\\theta'"],
    pi: true,
    field: [],
    curves: [{ points: rows.map(row => [row[1], row[2]]), sign: 1 }],
    nullclines: [],
    seeds: [[data[0][1], data[0][2]]],
  };

  drawPhaseField(q, p, spacing);
  curve(q, rows, 1, 2, '#397fab');

  // Equilibria at theta = k*pi: filled green (downward, k even), hollow red (upright, k odd)
  for (let k = Math.ceil(xmin / Math.PI); k <= Math.floor(xmax / Math.PI); k++) {
    dot(q, k * Math.PI, 0, k % 2 ? '#b95e50' : '#39725b', 3.5, k % 2 === 0);
  }

  // Current state
  dot(q, now[1], now[2], '#cf793d', 5);
  q.ctx.restore();

  // ---- Angle versus time ----
  const pad = Math.max(.3, (amax - amin) * .08);
  const a = chart('angle', [0, p.duration, amin - pad, amax + pad], 't (s)', 'θ (rad)');
  curve(a, rows, 0, 1, '#397fab');
  dot(a, time, now[1], '#cf793d', 5);
  a.ctx.restore();

  // ---- Pendulum and readouts ----
  drawPendulum(now[1]);
  byId('clock').textContent = 't = ' + time.toFixed(2) + ' s';
  byId('seek').value = time;
  byId('readout').textContent =
    'θ = ' + now[1].toFixed(3) + ' rad     θ′ = ' + now[2].toFixed(3) + ' rad/s';
}

function drawPendulum(theta) {
  const { ctx, W, H } = surface('pendulum');
  const cx = W / 2, cy = H / 2;
  const r = Math.min(W, H) * .36;
  const x = cx + r * Math.sin(theta);
  const y = cy + r * Math.cos(theta);

  // Dashed circle and vertical reference line
  ctx.strokeStyle = '#e3e9e2';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rod shadow
  ctx.strokeStyle = '#d5dcd4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(x + 4, y + 5);
  ctx.stroke();

  // Rod
  ctx.strokeStyle = '#34594b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(x, y);
  ctx.stroke();

  // Bob
  ctx.fillStyle = '#d9af52';
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#896f35';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Pivot
  ctx.fillStyle = '#34594b';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
  ctx.fill();
}

/* ------------------------------------------------------------------ *
 * Event wiring
 * ------------------------------------------------------------------ */
byId('controls').onsubmit = e => {
  e.preventDefault();
  apply();
};

// The shared menu fills the parameters and description from presets.mjs.
function loadPreset() {
  apply();
}

// Editing any field switches the preset menu to "Custom parameters" and pauses
ids.forEach(id => {
  byId(id).oninput = () => {
    byId('preset').value = 'custom';
    byId('preset-description').hidden = false;
    byId('preset-description').textContent = 'Custom parameters';
    pause();
  };
});

byId('play').onclick = () => {
  if (!simulation) return;
  if (playing) {
    pause();
    return;
  }
  if (time >= simulation.p.duration) time = 0;
  playing = true;
  last = performance.now();
  byId('play').textContent = 'Pause';
};

byId('restart').onclick = () => {
  pause();
  time = 0;
  draw();
};

byId('seek').oninput = () => {
  pause();
  time = Number(byId('seek').value);
  draw();
};

byId('reveal').onchange = draw;
byId('field').onchange = draw;

// Click the phase plane to set the initial angle and angular velocity
byId('phase').onclick = e => {
  if (!phaseView) return;
  const r = byId('phase').getBoundingClientRect();
  const { left, top, w, h, bounds: [a, b, c, d] } = phaseView;
  const X = e.clientX - r.left;
  const Y = e.clientY - r.top;

  if (X < left || X > left + w || Y < top || Y > top + h) return;

  const x = a + (X - left) / w * (b - a);
  const y = d - (Y - top) / h * (d - c);

  if (Math.abs(x) > 30 || Math.abs(y) > 30) {
    byId('error').textContent = 'Choose an initial angle and velocity between −30 and 30.';
    return;
  }

  byId('theta0').value = x.toFixed(5);
  byId('thetaDot0').value = y.toFixed(5);
  byId('preset').value = 'custom';
  byId('preset-description').hidden = false;
  byId('preset-description').textContent = 'Custom initial condition';
  apply();
};

// Animation loop (frame time is capped at 0.1 s so a stalled tab doesn't jump)
function frame(stamp) {
  if (playing && simulation) {
    time = Math.min(
      simulation.p.duration,
      time + Math.min(.1, (stamp - last) / 1000) * Number(byId('speed').value)
    );
    last = stamp;
    draw();
    if (time >= simulation.p.duration) pause();
  }
  requestAnimationFrame(frame);
}

new ResizeObserver(draw).observe(byId('phase'));
requestAnimationFrame(frame);

byId('show-grid').onchange = draw;
byId('h').oninput = draw;
