// config.js
// All user-configurable values live here. Units are SI unless noted.

export const CONFIG = {
  // Gravitational constant (m^3 kg^-1 s^-2)
  G: 6.674e-11,

  planet: {
    radiusM: 6378137,          // m, Earth equatorial radius (NASA Earth Fact Sheet)
    surfaceGravityMs2: 9.80,   // m/s^2 (NASA Earth Fact Sheet)
    rotation: {
      initialPeriodHours: 24
    }
  },

  // Real Moon values. Used as the starting point for both moons.
  realMoon: {
    massKg: 7.342e22,
    meanDistanceM: 3.844e8,    // reference only, not used by the simulation
    radiusM: 1.7374e6          // used for visuals only
  },

  // Time mapping: how many real seconds represent a simulated duration.
  timeMapping: {
    orbit: { simDays: 12, realSeconds: 16 },      // 12 days take 16 real seconds
    rotation: { simHours: 24, realSeconds: 2 }    // 24 hours take 2 real seconds
  },

  // Moon 1 and Moon 2 start with identical mass and period.
  moons: [
    { id: 1, massScale: 1.0, orbitalPeriodDays: 12, initialAngleDeg: 0 },
    { id: 2, massScale: 1.0, orbitalPeriodDays: 12, initialAngleDeg: 0 }
  ],

  observer: {
    longitudeDeg: 0,
    latitudeDeg: 45
  },

  // Slider and input ranges. Distances controlled via orbital period.
  ranges: {
    tidalForcePercent: { min: 0, max: 200, step: 1 },
    orbitalPeriodDays: { min: 1, max: 60, step: 0.1 },
    rotationPeriodHours: { min: 1, max: 240, step: 0.5 },
    angleDeg: { min: 0, max: 360, step: 1 },
    longitudeDeg: { min: -180, max: 180, step: 0.5 },
    latitudeDeg: { min: -90, max: 90, step: 0.5 }
  },

  // Scene units: 1 unit = 1 planetary radius.
  visual: {
    planetRadiusUnits: 1,
    moonVisualRadiusRadii: 0.27,
    observerMarkerRadiusRadii: 0.05,
    fitMargin: 1.15,            // camera framing margin around the largest orbit
    minCameraDistance: 3
  },
// Time × latitude graph
  graph: {
    latRows: 200,        // one row per pixel of canvas height
    subSamples: 4,       // sub-samples per hour, averaged into each column
    refreshMs: 250       // recompute interval for the graph
  },

  // Globe shader lookup texture (η over longitude × latitude, body frame)
  globeField: {
    lonCount: 128,
    latCount: 64
  },

  startPaused: true
};
