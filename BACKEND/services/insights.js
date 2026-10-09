// services/insights.js
// Turns computed segments into plain facts ("why is this route greener?").
// These numbers are what the LLM is allowed to talk about - nothing is guessed.
const { round } = require("./carbonModel");

function routeInsights(segments) {
  const totalKm = segments.reduce((s, x) => s + x.distanceKm, 0) || 1;
  const share = (pred) =>
    round((segments.filter(pred).reduce((s, x) => s + x.distanceKm, 0) / totalKm) * 100, 1);
  const climbM = segments.reduce((s, x) => s + Math.max(0, x.elevationChange || 0), 0);
  const descentM = segments.reduce((s, x) => s + Math.max(0, -(x.elevationChange || 0)), 0);
  return {
    highwayPct: share((s) => s.roadClass === "highway"),
    stopGoPct: share((s) => s.speedRatio < 0.6),
    unpavedOrTrackPct: share((s) => s.roadClass === "track" || s.roadClass === "unpaved"),
    totalClimbM: Math.round(climbM),
    totalDescentM: Math.round(descentM),
    avgRoadMultiplier: round(
      segments.reduce((s, x) => s + x.roadMultiplier * x.distanceKm, 0) / totalKm,
      3
    ),
    avgGradeMultiplier: round(
      segments.reduce((s, x) => s + x.gradeMultiplier * x.distanceKm, 0) / totalKm,
      3
    ),
  };
}

module.exports = { routeInsights };
