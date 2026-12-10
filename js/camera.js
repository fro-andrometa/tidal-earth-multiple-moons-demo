// camera.js
// Orbit camera: drag to rotate, no zoom. Distance auto-fits the largest orbit.

import * as THREE from 'three';
import { CONFIG } from './config.js';

export function createOrbitCamera(domElement) {
  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 10000);
  camera.up.set(0, 0, 1); // Z is the planet's pole and the orbital-plane normal

  const halfFovRad = THREE.MathUtils.degToRad(camera.fov / 2);
  const view = { yaw: 0.6, pitch: 0.4, distance: 10, aspect: 1 };
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  domElement.addEventListener('pointerdown', e => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    domElement.setPointerCapture(e.pointerId);
  });
  domElement.addEventListener('pointerup', () => { dragging = false; });
  domElement.addEventListener('pointercancel', () => { dragging = false; });
  domElement.addEventListener('pointermove', e => {
    if (!dragging) return;
    view.yaw -= (e.clientX - lastX) * 0.005;
    view.pitch = THREE.MathUtils.clamp(view.pitch + (e.clientY - lastY) * 0.005, -1.5, 1.5);
    lastX = e.clientX;
    lastY = e.clientY;
  });

  // Choose a distance so a circle of maxRadiusUnits fits on screen.
  function fitToRadius(maxRadiusUnits) {
    const needed = maxRadiusUnits * CONFIG.visual.fitMargin;
    const byHeight = needed / Math.tan(halfFovRad);
    const byWidth = needed / (Math.tan(halfFovRad) * view.aspect);
    view.distance = Math.max(CONFIG.visual.minCameraDistance, byHeight, byWidth);
  }

  function update() {
    const cp = Math.cos(view.pitch);
    camera.position.set(
      view.distance * cp * Math.cos(view.yaw),
      view.distance * cp * Math.sin(view.yaw),
      view.distance * Math.sin(view.pitch)
    );
    camera.lookAt(0, 0, 0);
  }

  function resize(width, height) {
    view.aspect = width / height;
    camera.aspect = view.aspect;
    camera.updateProjectionMatrix();
  }

  return { camera, fitToRadius, update, resize };
}
