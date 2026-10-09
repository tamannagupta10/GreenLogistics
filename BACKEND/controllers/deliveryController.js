// controllers/deliveryController.js
const Delivery = require("../models/Delivery");
const { httpError } = require("../middleware/errorHandler");
const { geocode } = require("../services/routeService");
const { getProfile, VEHICLE_TYPES } = require("../services/vehicleProfiles");

// POST /delivery  { pickup, destination, vehicle, weight }
async function createDelivery(req, res) {
  const { pickup, destination, vehicle, weight } = req.body || {};
  if (!pickup?.trim() || !destination?.trim()) throw httpError(400, "Pickup and destination are required");
  if (!VEHICLE_TYPES.includes(vehicle)) throw httpError(400, `Vehicle must be one of: ${VEHICLE_TYPES.join(", ")}`);
  const w = Number(weight);
  if (!Number.isFinite(w) || w < 0) throw httpError(400, "Weight must be a number >= 0");

  const profile = await getProfile(vehicle);
  const pickupCoords = req.body.pickupCoords || (await geocode(pickup));
  // Nominatim asks for max 1 request/second
  const destinationCoords = req.body.destinationCoords || (await new Promise((r) => setTimeout(r, 1100)).then(() => geocode(destination)));

  const delivery = await Delivery.create({
    userId: req.userId,
    pickup: pickup.trim(),
    destination: destination.trim(),
    pickupCoords,
    destinationCoords,
    vehicle,
    fuelType: profile.fuelType,
    weight: w,
  });
  res.status(201).json(delivery);
}

const RANGE_MS = { daily: 24 * 3600e3, weekly: 7 * 24 * 3600e3, monthly: 30 * 24 * 3600e3 };

// GET /deliveries?range=daily|weekly|monthly   (omit range = everything)
async function listDeliveries(req, res) {
  const filter = { userId: req.userId };
  const ms = RANGE_MS[req.query.range];
  if (ms) filter.createdAt = { $gte: new Date(Date.now() - ms) };
  // routeOptions (paths + segments) are heavy; the history table doesn't need them
  const rows = await Delivery.find(filter).select("-routeOptions -segments").sort({ createdAt: -1 }).lean();
  res.json(rows);
}

module.exports = { createDelivery, listDeliveries };
