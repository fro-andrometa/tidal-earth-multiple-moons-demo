// scene.js
// Builds the Three.js scene: planet, observer marker, moons, and orbit rings.
// Scene units are planetary radii.

import * as THREE from 'three';
import { CONFIG } from '../config.js';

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
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(40, -25, 30);
  scene.add(sun);

  // Everything fixed to the planet's body rotates together about +Z.
  const spin = new THREE.Group();
  scene.add(spin);

  const R = CONFIG.visual.planetRadiusUnits;

  // Sphere with poles along +Z so the equatorial plane is XY.
  const planetGeo = new THREE.SphereGeometry(R, 64, 48);
  planetGeo.rotateX(Math.PI / 2);
  const planet = new THREE.Mesh(
    planetGeo,
    new THREE.MeshStandardMaterial({ color: 0x3f6f9f, roughness: 0.9 })
  );
  spin.add(planet);

  // Wireframe grid so the spin is visible.
  const gridGeo = new THREE.SphereGeometry(R * 1.002, 24, 12);
  gridGeo.rotateX(Math.PI / 2);
  const grid = new THREE.LineSegments(
    new THREE.WireframeGeometry(gridGeo),
    new THREE.LineBasicMaterial({ color: 0x17324d })
  );
  spin.add(grid);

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
      new THREE.MeshStandardMaterial({ color: 0xbbbbbb })
    );
    scene.add(mesh);
    const ring = new THREE.LineLoop(
      circleGeometry(CONFIG.visual.orbitSegments || 256),
      new THREE.LineBasicMaterial({ color: 0x445566 })
    );
    scene.add(ring);
    return { mesh, ring };
  });

  function sync(snap) {
    spin.rotation.z = snap.spinRad;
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
