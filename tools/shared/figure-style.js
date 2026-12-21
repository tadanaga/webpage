// Shared by all five interactive math tools. Edit this block to restyle the plots.
// Sizes are in screen pixels. Use a CSS font family available in the browser.
const figureStyle = {
  tickFontSize: 16,          // Numbers along the axes
  tickFontFamily: 'system-ui',
  tickColor: '#52695a',

  axisFontSize: 20,          // Axis names, e.g. x, y and t
  axisFontFamily: 'Georgia, serif',
  axisFontStyle: 'italic',
  axisColor: '#253c35',

  gridColor: '#e9ede8',
  gridLineWidth: 1,
  axisLineColor: '#9cafaa',
  axisLineWidth: 1.5,
};

// Canvas layout. Keep the same scale on both axes for direction fields.
function plotFrame(width, height, [a, b, c, d], equalScale = true) {
  const { tickFontSize: tick, axisFontSize: axis } = figureStyle;
  const left = 3 * tick + 10;
  const top = axis + 12;
  const w = Math.max(1, width - left - Math.max(2 * tick, axis + 12));
  const h = Math.max(1, height - top - tick - 14);
  if (!equalScale) return { left, top, w, h };

  const scale = Math.min(w / (b - a), h / (d - c));
  return {
    scale,
    left: left + (w - scale * (b - a)) / 2,
    top: top + (h - scale * (d - c)) / 2,
  };
}

// Start a fresh set of labels on each redraw. Skip crowded numbers without
// changing the grid spacing, the solution or the clickable plot coordinates.
function plotLabels(ctx) {
  const style = figureStyle;
  const tick = style.tickFontSize;
  ctx.font = tick + 'px ' + style.tickFontFamily;
  ctx.fillStyle = style.tickColor;
  ctx.textBaseline = 'middle';
  let lastRight = -Infinity;
  let lastY = Infinity;

  return {
    x(value, x, bottom) {
      const half = ctx.measureText(value).width / 2;
      if (x - half < lastRight + 6) return;
      ctx.textAlign = 'center';
      ctx.fillText(value, x, bottom + 7 + tick / 2);
      lastRight = x + half;
    },
    y(value, left, y) {
      if (Math.abs(lastY - y) < tick + 4) return;
      ctx.textAlign = 'right';
      ctx.fillText(value, left - 8, y);
      lastY = y;
    },
    title(text, x, y, align = 'center') {
      ctx.font = style.axisFontStyle + ' ' + style.axisFontSize + 'px ' + style.axisFontFamily;
      ctx.fillStyle = style.axisColor;
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
    },
  };
}
