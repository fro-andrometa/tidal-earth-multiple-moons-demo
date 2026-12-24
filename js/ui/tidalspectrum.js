// tidalspectrum.js
// Draws the time × latitude grid onto the #tidal-graph canvas, with axes, labels, and markers.
// x = time in days from now (left = now, right = end of the longest orbit).
// y = latitude (top = +90°, bottom = -90°).
// Red marker = observer latitude, read from the panel's latitude box.

import { encodeGray } from '../data/tidegrid.js';

const MARGIN = { left: 30, right: 4, top: 10, bottom: 26 };

// Deviations smaller than this (in meters) are treated as zero. This stops
// floating-point noise from being stretched to full black and white.
const MIN_SCALE_M = 1e-6;

let canvas = null;
let ctx = null;
let image = null;
let plotW = 0;
let plotH = 0;

export function initTidalSpectrum() {
  canvas = document.getElementById('tidal-graph');
  if (!canvas) return;
  ctx = canvas.getContext('2d');
  plotW = canvas.width - MARGIN.left - MARGIN.right;
  plotH = canvas.height - MARGIN.top - MARGIN.bottom;
  image = ctx.createImageData(plotW, plotH);
}

function latToY(latDeg) {
  return MARGIN.top + ((90 - latDeg) / 180) * plotH;
}

function observerLatDeg() {
  const el = document.getElementById('lat-num');
  const v = Number(el ? el.value : NaN);
  return Number.isFinite(v) ? Math.max(-90, Math.min(90, v)) : null;
}

// Rounds a raw tick spacing up to 1, 2, or 5 times a power of ten.
function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  const n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return n * p;
}

function fillHeatmap(grid, scale) {
  const data = image.data;
  for (let y = 0; y < plotH; y++) {
    const row = Math.min(grid.rows - 1, Math.floor((y * grid.rows) / plotH));
    for (let x = 0; x < plotW; x++) {
      const col = Math.min(grid.cols - 1, Math.floor((x * grid.cols) / plotW));
      const gray = encodeGray(grid.values[row * grid.cols + col], scale);
      const idx = (y * plotW + x) * 4;
      data[idx] = gray;
      data[idx + 1] = gray;
      data[idx + 2] = gray;
      data[idx + 3] = 255;
    }
  }
}

function drawLatitudeAxis() {
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const lat of [90, 60, 30, 0, -30, -60, -90]) {
    const y = Math.round(latToY(lat)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN.left - 3, y);
    ctx.lineTo(MARGIN.left, y);
    ctx.stroke();
    ctx.fillText(`${lat}°`, MARGIN.left - 4, y);
  }

  // Dashed equator line across the plot.
  const eq = Math.round(latToY(0)) + 0.5;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(MARGIN.left, eq);
  ctx.lineTo(MARGIN.left + plotW, eq);
  ctx.stroke();
  ctx.setLineDash([]);

  // Vertical axis title.
  ctx.save();
  ctx.translate(7, MARGIN.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Latitude', 0, 0);
  ctx.restore();
}

function drawObserverMarker() {
  const lat = observerLatDeg();
  if (lat === null) return;
  const y = Math.round(latToY(lat)) + 0.5;

  ctx.strokeStyle = '#d00000';
  ctx.beginPath();
  ctx.moveTo(MARGIN.left, y);
  ctx.lineTo(MARGIN.left + plotW, y);
  ctx.stroke();

  ctx.fillStyle = '#d00000';
  ctx.fillRect(MARGIN.left - 6, y - 2, 4, 4);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
}

function drawTimeAxis(totalDays) {
  const bottom = MARGIN.top + plotH;
  const step = niceStep(totalDays / 6);

  ctx.textBaseline = 'middle';
  for (let k = 0; k * step <= totalDays + 1e-9; k++) {
    const t = k * step;
    const x = Math.round(MARGIN.left + (t / totalDays) * plotW) + 0.5;

    ctx.beginPath();
    ctx.moveTo(x, bottom);
    ctx.lineTo(x, bottom + 3);
    ctx.stroke();

    ctx.textAlign = t === 0 ? 'left' : (t >= totalDays - 1e-9 ? 'right' : 'center');
    ctx.fillText(t === 0 ? 'now' : `${+t.toFixed(2)}`, x, bottom + 8);
  }
}
// Robust scale: 98th percentile of |deviation|, with the noise floor applied.
function robustScale(grid) {
  const abs = Float64Array.from(grid.values, Math.abs).sort();
  const p = abs[Math.floor(abs.length * 0.98)] || 0;
  return Math.max(p, MIN_SCALE_M);
}

export function drawTidalSpectrum(grid) {
  if (!ctx) return;

	const scale = robustScale(grid);
  const totalDays = grid.cols / 24;

  // Clear the whole canvas, then paint the heatmap into the plot area.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  fillHeatmap(grid, scale);
  ctx.putImageData(image, MARGIN.left, MARGIN.top);

  // Overlays: labels, axes, and markers.
  ctx.font = '9px sans-serif';
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;

  ctx.strokeRect(MARGIN.left - 0.5, MARGIN.top - 0.5, plotW + 1, plotH + 1);
  drawLatitudeAxis();
  drawTimeAxis(totalDays);
  drawObserverMarker();

  // Bottom axis title with the color scale.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Time (days) · ±${scale.toPrecision(2)} m`, MARGIN.left + plotW / 2, canvas.height - 6);
}
