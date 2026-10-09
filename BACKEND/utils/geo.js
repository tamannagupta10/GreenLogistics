// utils/geo.js
// Keep at most `max` evenly spaced points (plus the last one) - keeps map payloads small.
function decimate(points, max = 400) {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  const out = [];
  for (let i = 0; i < max; i++) out.push(points[Math.round(i * step)]);
  return out;
}

module.exports = { decimate };
