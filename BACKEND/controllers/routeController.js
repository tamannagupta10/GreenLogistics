// controllers/routeController.js
const Delivery = require("../models/Delivery");
const { httpError } = require("../middleware/errorHandler");
const { getRouteOptions } = require("../services/routeService");
const { computeRoute, round } = require("../services/carbonModel");
const { getProfile } = require("../services/vehicleProfiles");
const { routeInsights } = require("../services/insights");

async function loadOwnDelivery(id, userId) {
  const d = await Delivery.findById(id);
  if (!d || String(d.userId) !== String(userId)) throw httpError(404, "Delivery not found");
  return d;
}

// POST /optimize-route  { deliveryId }
// route API -> segments -> carbon model per segment -> sum -> label fastest/shortest/lowest-carbon
async function optimizeRoute(req, res) {
  const delivery = await loadOwnDelivery(req.body?.deliveryId, req.userId);
  const profile = await getProfile(delivery.vehicle);
  if (!profile) throw httpError(400, "Unknown vehicle type");

  const raw = await getRouteOptions(delivery.pickupCoords, delivery.destinationCoords);

  const routes = raw.map((r) => {
    const calc = computeRoute(r.segments, profile, delivery.weight);
    return {
      distanceKm: round(r.distanceKm, 1),
      durationMin: Math.round(r.durationMin),
      avgSpeedKmh: round(r.avgSpeedKmh, 1),
      vehicle: delivery.vehicle,
      carbonKg: calc.totalCarbonKg,
      fuelUsed: calc.totalFuel,
      fuelUnit: calc.fuelUnit,
      elevationAvailable: r.elevationAvailable,
      pathCoords: r.pathCoords,
      segments: calc.segments.map((s) => ({
        distance: s.distanceKm,
        avgSpeed: s.avgSpeedKmh,
        roadClass: s.roadClass,
        speedRatio: s.speedRatio,
        elevationChange: s.elevationChange,
        roadMultiplier: s.roadMultiplier,
        gradeMultiplier: s.gradeMultiplier,
        fuel: s.fuel,
        carbon: s.carbon,
      })),
      insights: routeInsights(calc.segments),
    };
  });

  // Tag + label (A, B, C ...)
  const argmin = (key) => routes.reduce((bi, r, i) => (r[key] < routes[bi][key] ? i : bi), 0);
  const tagIdx = { fastest: argmin("durationMin"), shortest: argmin("distanceKm"), "lowest-carbon": argmin("carbonKg") };
  routes.forEach((r, i) => {
    r.tags = Object.entries(tagIdx).filter(([, idx]) => idx === i).map(([t]) => t);
    const name = `Route ${String.fromCharCode(65 + i)}`;
    r.label = r.tags.length ? `${name} (${r.tags.join(" / ")})` : name;
  });

  delivery.routeOptions = routes;
  delivery.status = "optimized";
  await delivery.save();

  res.json({ deliveryId: String(delivery._id), routes });
}

// POST /delivery/:id/select-route  { label }
// Saves the chosen route's totals on the delivery (dashboard / history read these).
async function selectRoute(req, res) {
  const delivery = await loadOwnDelivery(req.params.id, req.userId);
  const chosen = delivery.routeOptions.find((r) => r.label === req.body?.label);
  if (!chosen) throw httpError(400, "Unknown route - run route optimization first");

  // Baseline = what a default navigation app would pick (the fastest route)
  const fastest = delivery.routeOptions.reduce((m, r) => (r.durationMin < m.durationMin ? r : m));

  delivery.segments = chosen.segments;
  delivery.totalDistance = chosen.distanceKm;
  delivery.totalFuel = chosen.fuelUsed;
  delivery.totalCarbon = chosen.carbonKg;
  delivery.totalDuration = chosen.durationMin;
  delivery.optimizedRoute = chosen.label;
  delivery.co2Saved = Math.max(0, round(fastest.carbonKg - chosen.carbonKg, 2));
  delivery.status = "routed";
  await delivery.save();

  res.json({
    deliveryId: String(delivery._id),
    optimizedRoute: delivery.optimizedRoute,
    totalCarbon: delivery.totalCarbon,
    co2Saved: delivery.co2Saved,
  });
}

module.exports = { optimizeRoute, selectRoute };
