// backend.js
// Holds simulation state: planet, moons, and observer.
// Positions are stored as unit vectors plus distances.

import { CONFIG } from './config.js';
import * as MATH from './mathematics.js';

const TWO_PI = 2 * Math.PI;
const DEG = Math.PI / 180;
const SECONDS_PER_DAY = 86400;

const planetMassKg = MATH.planetMassFromGravity(
  CONFIG.planet.surfaceGravityMs2, CONFIG.planet.radiusM, CONFIG.G
);

function wrap(angle) {
  return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

function orbitCycleRealSeconds(periodDays) {
  return periodDays * CONFIG.timeMapping.orbit.realSeconds / CONFIG.timeMapping.orbit.simDays;
}

function rotationCycleRealSeconds(periodHours) {
  return periodHours * CONFIG.timeMapping.rotation.realSeconds / CONFIG.timeMapping.rotation.simHours;
}

function distanceFromPeriodDays(periodDays) {
  return MATH.orbitalRadiusFromPeriod(periodDays * SECONDS_PER_DAY, planetMassKg, CONFIG.G);
}

const state = {
  paused: CONFIG.startPaused,
  planet: {
    radiusM: CONFIG.planet.radiusM,
    massKg: planetMassKg,
    rotationPeriodHours: CONFIG.planet.rotation.initialPeriodHours,
    spinAngleRad: 0
  },
  observer: {
    longitudeDeg: CONFIG.observer.longitudeDeg,
    latitudeDeg: CONFIG.observer.latitudeDeg
  },
  moons: CONFIG.moons.map(cfg => ({
    id: cfg.id,
    massScale: cfg.massScale,
    massKg: cfg.massScale * CONFIG.realMoon.massKg,
    orbitalPeriodDays: cfg.orbitalPeriodDays,
    distanceM: distanceFromPeriodDays(cfg.orbitalPeriodDays),
    phaseRad: cfg.initialAngleDeg * DEG
  }))
};

function getMoon(id) {
  const moon = state.moons.find(m => m.id === id);
  if (!moon) throw new Error(`Unknown moon id: ${id}`);
  return moon;
}

// ---- Time stepping ----
export function update(dtSeconds) {
  if (state.paused) return;
  for (const m of state.moons) {
    m.phaseRad = wrap(m.phaseRad + TWO_PI * dtSeconds / orbitCycleRealSeconds(m.orbitalPeriodDays));
  }
  const spinStep = TWO_PI * dtSeconds / rotationCycleRealSeconds(state.planet.rotationPeriodHours);
  state.planet.spinAngleRad = wrap(state.planet.spinAngleRad + spinStep);
}

// ---- Setters (called from the UI) ----
export function setPaused(paused) {
  state.paused = paused;
}

export function setMoonMassPercent(id, percent) {
  const m = getMoon(id);
  m.massScale = percent / 100;
  m.massKg = m.massScale * CONFIG.realMoon.massKg;
}

export function setMoonPeriodDays(id, days) {
  const m = getMoon(id);
  m.orbitalPeriodDays = days;
  m.distanceM = distanceFromPeriodDays(days);
}

// perhaps a smoother way to do this is to instead, offset self moon

export function setMoonAngleDeg(id, deg) {
	let relativeMoon = (id == state.moons.length) ? (getMoon(id - 1)) : (getMoon(id + 1))
	let subtraction = (id == state.moons.length) ? (1) : (-1) // this is the cleanest way i could write it; this basically makes the moon go *after* previous if it's the last moon, and *before* previous. could get messy in a 3-body system, but who knows.
	if (relativeMoon != null) {
		getMoon(id).phaseRad = relativeMoon.phaseRad + (subtraction * wrap(deg * DEG))
	}
	return
	// might be worth resetting the orbits
}

export function setRotationPeriodHours(hours) {
  state.planet.rotationPeriodHours = hours;
}

export function setObserver(longitudeDeg, latitudeDeg) {
  state.observer.longitudeDeg = longitudeDeg;
  state.observer.latitudeDeg = latitudeDeg;
}

// ---- Getters for the math layer ----

// m_i(t): unit vector from planet center to moon i (inertial frame)
export function getMoonUnitVector(id) {
  return MATH.circularOrbitUnitVector(getMoon(id).phaseRad);
}

// n: observer's outward unit normal in the body frame
export function getObserverBodyNormal() {
  return MATH.unitVectorFromLonLat(
    state.observer.longitudeDeg * DEG,
    state.observer.latitudeDeg * DEG
  );
}

// n: observer's outward unit normal in the inertial frame (rotated by planet spin)
export function getObserverNormal() {
  return MATH.rotateAboutZ(getObserverBodyNormal(), state.planet.spinAngleRad);
}

// ---- Snapshot for rendering and UI ----
export function getSnapshot() {
  const R = state.planet.radiusM;
  const n = getObserverNormal();
  const moonVectors = state.moons.map(m => MATH.circularOrbitUnitVector(m.phaseRad));
  const tideHeightM = MATH.tideHeightEta(
    n,
    moonVectors,
    state.moons.map(m => m.distanceM),
    state.moons.map(m => m.massKg),
    { G: CONFIG.G, g: CONFIG.planet.surfaceGravityMs2, R }
  );

  const moons = state.moons.map((m, i) => ({
    id: m.id,
    massKg: m.massKg,
    orbitalPeriodDays: m.orbitalPeriodDays,
    distanceM: m.distanceM,
    distanceRadii: m.distanceM / R,
    angleDeg: m.phaseRad / DEG,
    unitVector: moonVectors[i]
  }));

  return {
    paused: state.paused,
    spinRad: state.planet.spinAngleRad,
    observerBodyNormal: getObserverBodyNormal(),
    moons,
    maxOrbitRadii: Math.max(...moons.map(m => m.distanceRadii)),
    tideHeightM
  };
}

// Read-only description of the current state for the tide calculations.
export function getTideModel() {
  return {
    G: CONFIG.G,
    g: CONFIG.planet.surfaceGravityMs2,
    R: state.planet.radiusM,
    spinRad: state.planet.spinAngleRad,
    rotationPeriodHours: state.planet.rotationPeriodHours,
    observerLonDeg: state.observer.longitudeDeg,
    moons: state.moons.map(m => ({
      phaseRad: m.phaseRad,
      periodDays: m.orbitalPeriodDays,
      distanceM: m.distanceM,
      massKg: m.massKg
    }))
  };
}

