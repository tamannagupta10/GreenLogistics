// services/carbonModel.js
// The blueprint's carbon model:
//   per segment:  FC(v, vehicle) x road_condition_multiplier x grade_adjustment
//   sum segments -> total fuel -> x emission factor -> total carbon
//
// Pure functions only (no DB / network) so it is easy to unit-test.

// Surface-quality multiplier + typical free-flow speed per OSM-style road class.
// freeFlowKmh is used to derive speedRatio when no live-traffic source exists.
const ROAD_CLASSES = {
  highway: { surface: 1.0, freeFlowKmh: 80 },
  residential: { surface: 1.05, freeFlowKmh: 40 },
  track: { surface: 1.2, freeFlowKmh: 25 },
  unpaved: { surface: 1.3, freeFlowKmh: 30 },
};

const MIN_SPEED = 5; // km/h - clamp so the quadratic stays sane in gridlock
const MAX_SPEED = 130;

const round = (n, d = 2) => {
  const f = 10 ** d;
  return Math.round((n + Number.EPSILON) * f) / f;
};

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Consumption per 100 km at speed v. Litres for fuel vehicles, kWh for EV.
function consumptionPer100km(profile, speedKmh) {
  if (profile.fuelType === "electric") {
    return profile.energyKwhPerKm * 100; // constant, per blueprint
  }
  const v = clamp(speedKmh, MIN_SPEED, MAX_SPEED);
  const { a, b, c } = profile.coefficients;
  return Math.max(0.1, a + b * v + c * v * v);
}

// Stop-go penalty: speedRatio < 0.6 -> 1.15x, rising linearly to 1.30x at <= 0.3
function stopGoMultiplier(speedRatio) {
  if (speedRatio == null || speedRatio >= 0.6) return 1;
  const t = clamp((0.6 - speedRatio) / 0.3, 0, 1);
  return 1.15 + 0.15 * t;
}

function roadConditionMultiplier(roadClass, speedRatio) {
  const surface = (ROAD_CLASSES[roadClass] || ROAD_CLASSES.residential).surface;
  return surface * stopGoMultiplier(speedRatio);
}

// grade = rise / run. Uphill costs fuel; downhill saves some (EVs regenerate more).
function gradeMultiplier(grade, profile) {
  if (!Number.isFinite(grade)) return 1;
  const g = clamp(grade, -0.12, 0.12);
  if (g >= 0) return Math.min(1.6, 1 + 6 * g);
  const k = profile.fuelType === "electric" ? 5 : 3;
  return Math.max(profile.fuelType === "electric" ? 0.6 : 0.8, 1 + k * g);
}

function payloadMultiplier(profile, weightKg) {
  const w = Number(weightKg) || 0;
  return 1 + Math.min(0.5, (profile.payloadPer100kg || 0) * (w / 100));
}

function inferSpeedRatio(avgSpeedKmh, roadClass) {
  const ff = (ROAD_CLASSES[roadClass] || ROAD_CLASSES.residential).freeFlowKmh;
  return clamp(avgSpeedKmh / ff, 0, 1.5);
}

// One segment: { distanceKm, avgSpeedKmh, roadClass, speedRatio?, elevationChangeM? }
function computeSegment(seg, profile, weightKg = 0) {
  const distanceKm = Number(seg.distanceKm);
  const avgSpeedKmh = Number(seg.avgSpeedKmh);
  const roadClass = ROAD_CLASSES[seg.roadClass] ? seg.roadClass : "residential";
  const speedRatio =
    seg.speedRatio != null ? Number(seg.speedRatio) : inferSpeedRatio(avgSpeedKmh, roadClass);
  const elevationChangeM = Number(seg.elevationChangeM) || 0;

  const per100 = consumptionPer100km(profile, avgSpeedKmh);
  const roadMult = roadConditionMultiplier(roadClass, speedRatio);
  const gradeMult = gradeMultiplier(
    distanceKm > 0 ? elevationChangeM / (distanceKm * 1000) : 0,
    profile
  );
  const payloadMult = payloadMultiplier(profile, weightKg);

  const fuel = (per100 / 100) * distanceKm * roadMult * gradeMult * payloadMult;
  const carbon = fuel * profile.emissionFactor;

  return {
    distanceKm: round(distanceKm, 3),
    avgSpeedKmh: round(avgSpeedKmh, 1),
    roadClass,
    speedRatio: round(speedRatio, 3),
    elevationChange: round(elevationChangeM, 1),
    roadMultiplier: round(roadMult, 3),
    gradeMultiplier: round(gradeMult, 3),
    fuel: round(fuel, 4),
    carbon: round(carbon, 4),
  };
}

// Whole route: sums segment fuel, then carbon.
function computeRoute(segments, profile, weightKg = 0) {
  const out = segments.map((s) => computeSegment(s, profile, weightKg));
  const totalFuel = out.reduce((s, x) => s + x.fuel, 0);
  const totalCarbon = out.reduce((s, x) => s + x.carbon, 0);
  const totalDistance = out.reduce((s, x) => s + x.distanceKm, 0);
  return {
    segments: out,
    totalDistanceKm: round(totalDistance, 2),
    totalFuel: round(totalFuel, 2),
    totalCarbonKg: round(totalCarbon, 2),
    fuelUnit: profile.unit,
  };
}

module.exports = {
  ROAD_CLASSES,
  consumptionPer100km,
  stopGoMultiplier,
  roadConditionMultiplier,
  gradeMultiplier,
  payloadMultiplier,
  inferSpeedRatio,
  computeSegment,
  computeRoute,
  round,
};
