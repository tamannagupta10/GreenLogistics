const test = require("node:test");
const assert = require("node:assert");
const cm = require("../services/carbonModel");
const { DEFAULT_PROFILES } = require("../services/vehicleProfiles");
const P = Object.fromEntries(DEFAULT_PROFILES.map((p) => [p.type, p]));

test("FC(v) is U-shaped for fuel vehicles", () => {
  for (const t of ["2W", "car-petrol", "car-diesel", "truck-diesel"]) {
    const f = (v) => cm.consumptionPer100km(P[t], v);
    assert.ok(f(10) > f(60) && f(120) > f(60), `${t} should be U-shaped`);
  }
});

test("EV ignores FC(v): constant kWh/100km", () => {
  assert.equal(cm.consumptionPer100km(P.EV, 20), cm.consumptionPer100km(P.EV, 100));
});

test("stop-go multiplier: none >=0.6, 1.15 at 0.6-, 1.30 at <=0.3", () => {
  assert.equal(cm.stopGoMultiplier(0.8), 1);
  assert.ok(Math.abs(cm.stopGoMultiplier(0.599) - 1.15) < 0.01);
  assert.ok(Math.abs(cm.stopGoMultiplier(0.2) - 1.3) < 1e-9);
});

test("uphill costs more, downhill saves", () => {
  assert.ok(cm.gradeMultiplier(0.03, P["car-petrol"]) > 1);
  assert.ok(cm.gradeMultiplier(-0.03, P["car-petrol"]) < 1);
});

test("blueprint scenario: longer-but-smoother route can emit less carbon", () => {
  // A: shorter, fast (78 km/h) but hilly + some stop-go; B: longer, steady 58 km/h, flat
  const A = cm.computeRoute(
    [{ distanceKm: 320, avgSpeedKmh: 78, roadClass: "highway", speedRatio: 0.55, elevationChangeM: 640 }],
    P["truck-diesel"], 5000);
  const B = cm.computeRoute(
    [{ distanceKm: 340, avgSpeedKmh: 58, roadClass: "highway", speedRatio: 0.9, elevationChangeM: 0 }],
    P["truck-diesel"], 5000);
  console.log("   A:", A.totalCarbonKg, "kg  B:", B.totalCarbonKg, "kg");
  assert.ok(B.totalCarbonKg < A.totalCarbonKg);
});

test("computeRoute sums segments", () => {
  const r = cm.computeRoute(
    [{ distanceKm: 10, avgSpeedKmh: 60, roadClass: "highway" }, { distanceKm: 10, avgSpeedKmh: 60, roadClass: "highway" }],
    P["car-petrol"]);
  const one = cm.computeRoute([{ distanceKm: 10, avgSpeedKmh: 60, roadClass: "highway" }], P["car-petrol"]);
  assert.ok(Math.abs(r.totalCarbonKg - 2 * one.totalCarbonKg) < 0.02);
});
