// panel.js
// Wires HTML sliders and number inputs to the backend and shows readouts.

import { CONFIG } from '../config.js';
import * as Backend from '../backend.js';

let obsLon = CONFIG.observer.longitudeDeg;
let obsLat = CONFIG.observer.latitudeDeg;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

// Links a slider (id) and a number input (id + "-num") to one value.
function setupPair(baseId, range, initial, onChange) {
  const slider = document.getElementById(baseId);
  const number = document.getElementById(`${baseId}-num`);
  for (const el of [slider, number]) {
    el.min = range.min;
    el.max = range.max;
    el.step = range.step;
  }

  const apply = (raw, source) => {
    const v = Number(raw);
    if (Number.isNaN(v)) return;
    const c = clamp(v, range.min, range.max);
    if (source !== slider) slider.value = c;
    if (source !== number) number.value = c;
    onChange(c);
  };

  slider.addEventListener('input', () => apply(slider.value, slider));
  number.addEventListener('input', () => apply(number.value, number));

  slider.value = initial;
  number.value = initial;
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el && el.textContent !== text) el.textContent = text;
}

export function initPanel() {
  const r = CONFIG.ranges;
  const [m1, m2] = CONFIG.moons;

  setupPair('tidal-1', r.tidalForcePercent, m1.massScale * 100, v => Backend.setMoonMassPercent(1, v));
  setupPair('tidal-2', r.tidalForcePercent, m2.massScale * 100, v => Backend.setMoonMassPercent(2, v));
  setupPair('period-1', r.orbitalPeriodDays, m1.orbitalPeriodDays, v => Backend.setMoonPeriodDays(1, v));
  setupPair('period-2', r.orbitalPeriodDays, m2.orbitalPeriodDays, v => Backend.setMoonPeriodDays(2, v));
  setupPair('angle-1', r.angleDeg, m1.initialAngleDeg, v => Backend.setMoonAngleDeg(1, v));
  setupPair('angle-2', r.angleDeg, m2.initialAngleDeg, v => Backend.setMoonAngleDeg(2, v));
  setupPair('rotation', r.rotationPeriodHours, CONFIG.planet.rotation.initialPeriodHours,
    v => Backend.setRotationPeriodHours(v));
  setupPair('lon', r.longitudeDeg, obsLon, v => {
    obsLon = v;
    Backend.setObserver(obsLon, obsLat);
  });
  setupPair('lat', r.latitudeDeg, obsLat, v => {
    obsLat = v;
    Backend.setObserver(obsLon, obsLat);
  });

  const pause = document.getElementById('pause');
  pause.checked = CONFIG.startPaused;
  pause.addEventListener('change', () => Backend.setPaused(pause.checked));
}

export function updatePanel(snap) {
  for (const m of snap.moons) {
    setText(`mass-${m.id}`, `${m.massKg.toExponential(3)} kg`);
    setText(`dist-${m.id}`, `${Math.round(m.distanceM).toLocaleString('en-US')} m`);
    setText(`radii-${m.id}`, `${m.distanceRadii.toFixed(2)} planetary radii`);
  }
  setText('tide', `Tide Height at Observer Position: ${snap.tideHeightM.toFixed(3)} m`);
}
