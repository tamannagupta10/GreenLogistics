// AI/prompts/routeExplanation.js
// The LLM only ever sees numbers the carbon model already computed.

const SYSTEM = `You are the sustainability assistant inside GreenLogistics, a delivery route carbon optimizer.
Rules:
- Use ONLY the figures in the DATA block. Never invent numbers, roads, or places.
- Explain differences using the drivers provided: average speed vs. the efficient 50-70 km/h band, share of stop-go driving, road class mix, climb/descent, and distance.
- Be concise (under 150 words), plain language, and state the key numbers.
- If the question isn't about these routes or carbon, say you can only help with the route data.`;

function buildRouteTable(delivery) {
  return delivery.routeOptions
    .map((r) => {
      const i = r.insights || {};
      return [
        `${r.label}${r.tags?.length ? ` [${r.tags.join(", ")}]` : ""}:`,
        `distance ${r.distanceKm} km, duration ${r.durationMin} min, avg speed ${r.avgSpeedKmh} km/h,`,
        `vehicle ${delivery.vehicle} (load ${delivery.weight} kg),`,
        `fuel ${r.fuelUsed} ${r.fuelUnit}, carbon ${r.carbonKg} kg CO2,`,
        `highway ${i.highwayPct}% of distance, stop-go ${i.stopGoPct}% of distance,`,
        `unpaved/track ${i.unpavedOrTrackPct}%, climb ${i.totalClimbM} m, descent ${i.totalDescentM} m`,
      ].join(" ");
    })
    .join("\n");
}

function buildPrompt(delivery, question) {
  return `DATA (${delivery.pickup} -> ${delivery.destination}):
${buildRouteTable(delivery)}

QUESTION: ${question}`;
}

// Deterministic explanation used when no LLM key is configured / the LLM call fails.
function fallbackExplanation(delivery) {
  const routes = [...delivery.routeOptions].sort((a, b) => a.carbonKg - b.carbonKg);
  const best = routes[0];
  if (routes.length === 1) {
    return `Only one drivable route was found: ${best.label} - ${best.distanceKm} km at an average ${best.avgSpeedKmh} km/h, emitting ${best.carbonKg} kg CO2 (${best.fuelUsed} ${best.fuelUnit}).`;
  }
  const worst = routes[routes.length - 1];
  const saved = +(worst.carbonKg - best.carbonKg).toFixed(2);
  const pct = worst.carbonKg > 0 ? +((saved / worst.carbonKg) * 100).toFixed(1) : 0;
  const bi = best.insights || {};
  const wi = worst.insights || {};
  const parts = [];
  parts.push(
    `${best.label} is the greenest at ${best.carbonKg} kg CO2, ${saved} kg (${pct}%) less than ${worst.label} (${worst.carbonKg} kg).`
  );
  const dd = +(best.distanceKm - worst.distanceKm).toFixed(1);
  if (dd > 0) parts.push(`It is ${dd} km longer, but its average speed is ${best.avgSpeedKmh} km/h versus ${worst.avgSpeedKmh} km/h.`);
  else parts.push(`It is also ${Math.abs(dd)} km shorter (${best.distanceKm} vs ${worst.distanceKm} km).`);
  if (wi.stopGoPct > bi.stopGoPct)
    parts.push(`${worst.label} spends ${wi.stopGoPct}% of its distance in stop-go conditions versus ${bi.stopGoPct}%, which raises fuel burn.`);
  if (wi.totalClimbM > bi.totalClimbM)
    parts.push(`It also climbs ${wi.totalClimbM} m versus ${bi.totalClimbM} m, and uphill driving costs extra fuel.`);
  return parts.join(" ");
}

module.exports = { SYSTEM, buildPrompt, fallbackExplanation };
