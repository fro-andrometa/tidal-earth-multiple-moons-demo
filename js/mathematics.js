// mathematics.js
// Pure formulas. Helpers needed by the simulation are implemented.
// Tidal formulas are stubs, kept here for later implementation.

// M = g R^2 / G  (from g = G M / R^2)
export function planetMassFromGravity(surfaceGravity, radius, G) {
  return (surfaceGravity * radius * radius) / G;
}

// Kepler's Third Law: a = cube root(G M T^2 / (4 pi^2)), where T is in seconds.
export function orbitalRadiusFromPeriod(periodSeconds, centralMassKg, G) {
  return Math.cbrt((G * centralMassKg * periodSeconds * periodSeconds) / (4 * Math.PI * Math.PI));
}

// Unit vector from longitude and latitude (radians) in the planet's body frame.
export function unitVectorFromLonLat(lonRad, latRad) {
  const c = Math.cos(latRad);
  return [c * Math.cos(lonRad), c * Math.sin(lonRad), Math.sin(latRad)];
}

// Rotate a 3D vector about the +Z axis by angleRad (counterclockwise).
export function rotateAboutZ(v, angleRad) {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]];
}

// Unit vector from planet center to a moon in the equatorial plane (z = 0).
export function circularOrbitUnitVector(angleRad) {
  return [Math.cos(angleRad), Math.sin(angleRad), 0];
}

// ---------------------------------------------------------------------------
// TIDAL FORMULAS
// ---------------------------------------------------------------------------

// Spec: A_i = G * M_i * R^2 / (g * d_i^3)
export function tidalAmplitudeA(G, moonMassKg, radiusM, surfaceGravity, distanceM) {
	return (G*moonMassKg * (radiusM*radiusM))/(surfaceGravity*distanceM*distanceM*distanceM)
}

// Spec term: (3 x^2 - 1) / 2, where x = dot product between n and m
export function legendreP2(x) {
	return ((3 * x*x) - 1)/2
}

// Spec: eta(n, t) = sum over i = 1..n of A_i * (3 (n . m_i)^2 - 1) / 2, n being number of bodies.
export function tideHeightEta(nVec, moonUnitVectors, moonDistancesM, moonMassesKg, constants) {
  const { G, g, R } = constants;
  let eta = 0;

  for (let i = 0; i < moonUnitVectors.length; i++) {
    const m = moonUnitVectors[i];
    const d = moonDistancesM[i];
    const M = moonMassesKg[i];

    const dot = nVec[0] * m[0] + nVec[1] * m[1] + nVec[2] * m[2]; // n dot m_i
    const A = tidalAmplitudeA(G, M, R, g, d);
    eta += A * legendreP2(dot);
  }
  return eta; 
}
