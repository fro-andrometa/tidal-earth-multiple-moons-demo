// main.js
// Entry point: renderer, render loop, and wiring between modules.

import * as THREE from 'three';
import * as Backend from './backend.js';
import { createOrbitCamera } from './camera.js';
import { createScene } from './scene/scene.js';
import { initPanel, updatePanel } from './ui/panel.js';

const container = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const world = createScene();
const orbitCamera = createOrbitCamera(renderer.domElement);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  orbitCamera.resize(w, h);
}
window.addEventListener('resize', resize);
resize();

initPanel();

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1); // seconds, capped
  lastTime = now;

  Backend.update(dt);
  const snap = Backend.getSnapshot();

  world.sync(snap);
  orbitCamera.fitToRadius(snap.maxOrbitRadii);
  orbitCamera.update();
  renderer.render(world.scene, orbitCamera.camera);

  updatePanel(snap);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
