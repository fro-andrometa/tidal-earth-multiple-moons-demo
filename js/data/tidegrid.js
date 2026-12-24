// tidegrid.js
// Computes tide values for the graph (time × latitude) and the globe (longitude × latitude).
// Uses only the physics in mathematics.js (tideHeightEta). No rendering code here.
//
// Time is in simulated hours. Hour h is offset from the current instant.
// Phase advance:  moon phase += 2π · h / (periodDays · 24)
// Spin advance:   planet spin += 2π · h / rotationPeriodHours

import * as MATH from '../mathematics.js';

const TWO_PI = 2 * Math.PI;
const DEG = Math.PI / 180;

// η at a body-frame (lon, lat) point, hoursAhead simulated hours from now.
function evaluateEta(model, lonRad, latRad, hoursAhead) {
  const moonVectors = [];
  const distances = [];
  const masses = [];

  for (const m of model.moons) {
    const phase = m.phaseRad + TWO_PI * hoursAhead / (m.periodDays * 24);
    moonVectors.push(MATH.circularOrbitUnitVector(phase));
    distances.push(m.distanceM);
    masses.push(m.massKg);
  }

  // Body-frame normal of the point, rotated into the inertial frame.
  const spin = model.spinRad + TWO_PI * hoursAhead / model.rotationPeriodHours;
  const n = MATH.rotateAboutZ(MATH.unitVectorFromLonLat(lonRad, latRad), spin);

  return MATH.tideHeightEta(n, moonVectors, distances, masses, {
    G: model.G,
    g: model.g,
    R: model.R
  });
}

// Maps a value to a gray byte: -maxAbs → 0 (black), 0 → 128 (gray), +maxAbs → 255 (white).
export function encodeGray(value, maxAbs) {
  if (maxAbs === 0) return 128;
  const t = Math.max(-1, Math.min(1, value / maxAbs));
  return Math.round(127.5 + 127.5 * t);
}

// Time × latitude grid at the observer's longitude.
// rows: north at row 0, south at the last row.
// cols: hours across the longest orbit, starting now.
// Each value is the mean of subSamples evaluations within that hour.
// Values are raw η (meters), so gray = 0 is the global mean tide.
export function computeHourlyGrid(model, latRows, subSamples) {
  const longestDays = Math.max(...model.moons.map(m => m.periodDays));
  const cols = Math.max(1, Math.round(longestDays * 24));
  const values = new Float64Array(latRows * cols);
  const lonRad = model.observerLonDeg * DEG;
  let maxAbs = 0;

  for (let r = 0; r < latRows; r++) {
    const latDeg = 90 - (r + 0.5) * 180 / latRows;
    const latRad = latDeg * DEG;
    const rowStart = r * cols;

    for (let h = 0; h < cols; h++) {
      let hourSum = 0;
      for (let s = 0; s < subSamples; s++) {
        hourSum += evaluateEta(model, lonRad, latRad, h + (s + 0.5) / subSamples);
      }
      const v = hourSum / subSamples;
      values[rowStart + h] = v;
      maxAbs = Math.max(maxAbs, Math.abs(v));
    }
  }

  return { rows: latRows, cols, values, maxAbs };
}

// Longitude × latitude field at the current instant, encoded as gray bytes for a texture.
// Texture layout: column i ↔ longitude, row j ↔ latitude, row 0 = south pole.
export function computeGlobeField(model, lonCount, latCount) {
  const eta = new Float64Array(lonCount * latCount);
  let maxAbs = 0;

  for (let j = 0; j < latCount; j++) {
    const latRad = (-90 + (j + 0.5) * 180 / latCount) * DEG;
    for (let i = 0; i < lonCount; i++) {
      const lonRad = (-180 + (i + 0.5) * 360 / lonCount) * DEG;
      const v = evaluateEta(model, lonRad, latRad, 0);
      eta[j * lonCount + i] = v;
      maxAbs = Math.max(maxAbs, Math.abs(v));
    }
  }

  const bytes = new Uint8Array(lonCount * latCount);
  for (let k = 0; k < bytes.length; k++) {
    bytes[k] = encodeGray(eta[k], maxAbs);
  }
  return bytes;
}
