// controllers/dashboardController.js
const Delivery = require("../models/Delivery");
const { round } = require("../services/carbonModel");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// GET /dashboard - only deliveries where a route was actually chosen count.
async function getDashboard(req, res) {
  const all = await Delivery.find({ userId: req.userId }).select("-routeOptions -segments").lean();
  const done = all.filter((d) => d.status === "routed");

  const totalCarbon = done.reduce((s, d) => s + (d.totalCarbon || 0), 0);
  const totalFuel = done.reduce((s, d) => s + (d.totalFuel || 0), 0);
  const totalDistance = done.reduce((s, d) => s + (d.totalDistance || 0), 0);
  const saved = done.reduce((s, d) => s + (d.co2Saved || 0), 0);

  const byMonth = new Map(); // "2026-10" -> kg
  for (const d of done) {
    const dt = new Date(d.createdAt);
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
    byMonth.set(key, (byMonth.get(key) || 0) + (d.totalCarbon || 0));
  }
  const monthlyTrend = [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, kg]) => ({
      month: `${MONTHS[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`,
      carbonKg: round(kg, 2),
    }));

  res.json({
    totalDeliveries: done.length,
    pendingDeliveries: all.length - done.length,
    totalCarbonKg: round(totalCarbon, 2),
    avgEmissionsKg: done.length ? round(totalCarbon / done.length, 2) : 0,
    totalFuel: round(totalFuel, 2),
    totalDistanceKm: round(totalDistance, 1),
    co2SavedKg: round(saved, 2),
    monthlyTrend,
  });
}

module.exports = { getDashboard };
