// globetidespectrumshader.js
// Per-pixel shader for the planet. Each fragment looks up the tide value for its
// body-frame longitude and latitude in a grayscale lookup texture (black = negative,
// gray = 0, white = positive). The texture is refreshed from tidegrid.js each frame.

import * as THREE from 'three';
import { CONFIG } from '../config.js';

const vertexShader = `
  varying vec3 vBody;
  void main() {
    // Object space is the planet's body frame (rotation is applied to the group).
    vBody = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D tField;
  varying vec3 vBody;
  const float PI = 3.14159265358979;

  void main() {
    float lon = atan(vBody.y, vBody.x);                    // -π .. π
    float lat = asin(clamp(vBody.z, -1.0, 1.0));           // -π/2 .. π/2
    vec2 uv = vec2(lon / (2.0 * PI) + 0.5, lat / PI + 0.5);
    float g = texture2D(tField, uv).r;
    gl_FragColor = vec4(vec3(g), 1.0);
  }
`;

export function createTideShader() {
  const { lonCount, latCount } = CONFIG.globeField;
  const data = new Uint8Array(lonCount * latCount);

  const texture = new THREE.DataTexture(
    data, lonCount, latCount, THREE.RedFormat, THREE.UnsignedByteType
  );
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;        // longitude wraps around
  texture.wrapT = THREE.ClampToEdgeWrapping;   // latitude clamps at the poles
  texture.needsUpdate = true;

  const material = new THREE.ShaderMaterial({
    uniforms: { tField: { value: texture } },
    vertexShader,
    fragmentShader
  });

  return { material, texture, data };
}

// Copies new gray values into the lookup texture.
export function updateTideShader(handle, bytes) {
  handle.data.set(bytes);
  handle.texture.needsUpdate = true;
}
