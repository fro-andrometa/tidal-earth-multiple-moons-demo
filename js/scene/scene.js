// scene.js
// Builds the Three.js scene: planet, observer marker, moons, and orbit rings.
// Scene units are planetary radii.

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { createTideShader, updateTideShader } from './globetidespectrumshader.js';

function circleGeometry(segments) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const a = (2 * Math.PI * i) / segments;
    pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

export function createScene() {
  const scene = new THREE.Scene();
  const R = CONFIG.visual.planetRadiusUnits;

  // Everything fixed to the planet's body rotates together about +Z.
  const spin = new THREE.Group();
  scene.add(spin);

  // Sphere with poles along +Z so the equatorial plane is XY.
  const planetGeo = new THREE.SphereGeometry(R, 64, 48);
  planetGeo.rotateX(Math.PI / 2);
  const tide = createTideShader();
  const planet = new THREE.Mesh(planetGeo, tide.material);
  spin.add(planet);

  // Observer marker (in the body frame).
  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(CONFIG.visual.observerMarkerRadiusRadii, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xff4040 })
  );
  spin.add(marker);

  // Moons and orbit rings, in the same order as CONFIG.moons.
  const moons = CONFIG.moons.map(() => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(CONFIG.visual.moonVisualRadiusRadii, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0xbbbbbb })
    );
    scene.add(mesh);
    const ring = new THREE.LineLoop(
      circleGeometry(CONFIG.visual.orbitSegments || 256),
      new THREE.LineBasicMaterial({ color: 0x445566 })
    );
    scene.add(ring);
    return { mesh, ring };
  });

  // globeBytes: Uint8Array from computeGlobeField (one gray value per texel).
  function sync(snap, globeBytes) {
    spin.rotation.z = snap.spinRad;
    updateTideShader(tide, globeBytes);

    const n = snap.observerBodyNormal;
    marker.position.set(n[0], n[1], n[2]).multiplyScalar(R * 1.01);

    snap.moons.forEach((s, i) => {
      const { mesh, ring } = moons[i];
      const d = s.distanceRadii;
      mesh.position.set(s.unitVector[0] * d, s.unitVector[1] * d, s.unitVector[2] * d);
      ring.scale.setScalar(d);
    });
  }

  return { scene, sync };
}
