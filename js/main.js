// main.js
// Entry point: renderer, render loop, and wiring between modules.

import * as THREE from 'three';
import * as Backend from './backend.js';
import { CONFIG } from './config.js';
import { createOrbitCamera } from './camera.js';
import { createScene } from './scene/scene.js';
import { initPanel, updatePanel } from './ui/panel.js';
import { initTidalSpectrum, drawTidalSpectrum } from './ui/tidalspectrum.js';
import { computeHourlyGrid, computeGlobeField } from './data/tidegrid.js';

const container = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const world = createScene();
const orbit = createOrbitCamera(renderer.domElement);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  orbit.resize(w, h);
}
window.addEventListener('resize', resize);
resize();

initPanel();
initTidalSpectrum();

let lastTime = performance.now();
let lastGraph = -Infinity;

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1); // seconds, capped
  lastTime = now;

  Backend.update(dt);
  const snap = Backend.getSnapshot();
  const model = Backend.getTideModel();

  // Globe: per-frame lookup texture of the current tide field.
  const globeBytes = computeGlobeField(model, CONFIG.globeField.lonCount, CONFIG.globeField.latCount);
  world.sync(snap, globeBytes);
  orbit.fitToRadius(snap.maxOrbitRadii);
  orbit.update();
  renderer.render(world.scene, orbit.camera);

  // Graph: recomputed on a timer, since it samples a full orbit each time.
  if (now - lastGraph >= CONFIG.graph.refreshMs) {
    lastGraph = now;
    drawTidalSpectrum(computeHourlyGrid(model, CONFIG.graph.latRows, CONFIG.graph.subSamples));
  }

  updatePanel(snap);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
