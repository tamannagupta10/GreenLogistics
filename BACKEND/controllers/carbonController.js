// controllers/carbonController.js
const { httpError } = require("../middleware/errorHandler");
const { computeSegment, inferSpeedRatio, ROAD_CLASSES, consumptionPer100km } = require("../services/carbonModel");
const { getProfile } = require("../services/vehicleProfiles");

// POST /carbon  { distanceKm, avgSpeedKmh, vehicle, roadClass, [weight], [elevationChangeM] }
// Quick one-segment estimate (the Carbon Calculator page).
async function calculate(req, res) {
  const { distanceKm, avgSpeedKmh, vehicle, roadClass = "highway", weight = 0, elevationChangeM = 0 } = req.body || {};
  const d = Number(distanceKm);
  const v = Number(avgSpeedKmh);
  if (!(d > 0)) throw httpError(400, "Distance must be greater than 0");
  if (!(v > 0)) throw httpError(400, "Average speed must be greater than 0");
  if (!ROAD_CLASSES[roadClass]) throw httpError(400, `roadClass must be one of: ${Object.keys(ROAD_CLASSES).join(", ")}`);
  const profile = await getProfile(vehicle);
  if (!profile) throw httpError(400, "Unknown vehicle type");

  const seg = computeSegment(
    { distanceKm: d, avgSpeedKmh: v, roadClass, speedRatio: inferSpeedRatio(v, roadClass), elevationChangeM },
    profile,
    weight
  );
  res.json({
    totalCarbonKg: seg.carbon,
    totalFuel: seg.fuel,
    fuelUnit: profile.unit,
    roadMultiplier: seg.roadMultiplier,
    gradeMultiplier: seg.gradeMultiplier,
    speedRatio: seg.speedRatio,
    per100km: Math.round(consumptionPer100km(profile, v) * 100) / 100,
  });
}

module.exports = { calculate };
