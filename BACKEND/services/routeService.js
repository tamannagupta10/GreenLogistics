// services/routeService.js
// Directions (OSRM) + geocoding (Nominatim/OSM) + Elevation (Open-Meteo).
// All free and key-less. Override URLs in .env to self-host or swap providers.
//
// Output: route options, each with the *segments* the carbon model needs:
//   { distanceKm, avgSpeedKmh, roadClass, speedRatio, elevationChangeM }

const { httpError } = require("../middleware/errorHandler");
const { ROAD_CLASSES, inferSpeedRatio } = require("./carbonModel");
const { decimate } = require("../utils/geo");


    const OSRM = () => process.env.OSRM_BASE_URL || "https://router.project-osrm.org";
const NOMINATIM = () => process.env.NOMINATIM_BASE_URL || "https://nominatim.openstreetmap.org";
const ELEVATION = () => process.env.ELEVATION_URL || "https://api.open-meteo.com/v1/elevation";

const CONTACT_EMAIL = () => (process.env.NOMINATIM_CONTACT_EMAIL || "").trim();

const UA = () =>
  `GreenLogistics/1.0 (${CONTACT_EMAIL() || "student project"})`;

// Cache geocoding results and queue requests to avoid hitting Nominatim too quickly.
const geocodeCache = new Map();
let nominatimQueue = Promise.resolve();
let lastNominatimRequestAt = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function enqueueNominatim(taskFn) {
  const task = nominatimQueue.then(async () => {
    const waitMs = Math.max(
      0,
      1100 - (Date.now() - lastNominatimRequestAt)
    );

    if (waitMs > 0) await sleep(waitMs);

    lastNominatimRequestAt = Date.now();
    return taskFn();
  });

  nominatimQueue = task.catch(() => undefined);
  return task;
}

async function getJson(url, label, extraHeaders = {}) {
  let res;

  try {
    res = await fetch(url, {
      headers: {
        "User-Agent": UA(),
        Accept: "application/json",
        ...extraHeaders,
      },
      signal: AbortSignal.timeout(20000),
    });
  } catch (e) {
    console.error(`${label} request failed:`, e.message);
    throw httpError(502, `${label} is unreachable right now. Try again shortly.`);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`${label} response ${res.status}: ${body.slice(0, 500)}`);
    throw httpError(502, `${label} returned an error (${res.status}).`);
  }

  return res.json();
}

// Geocode a place name into latitude and longitude.
async function geocode(query) {
  const cacheKey = String(query).trim().toLowerCase();

  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey);
  }

  const lookup = enqueueNominatim(async () => {
    const params = new URLSearchParams({
      format: "jsonv2",
      limit: "1",
      q: String(query).trim(),
    });

    if (CONTACT_EMAIL()) {
      params.set("email", CONTACT_EMAIL());
    }

    const url = `${NOMINATIM()}/search?${params.toString()}`;
    const results = await getJson(url, "Geocoding service");

    if (!Array.isArray(results) || results.length === 0) {
      throw httpError(
        422,
        `Couldn't find "${query}" on the map. Try a more specific place name.`
      );
    }

    return {
      lat: Number(results[0].lat),
      lng: Number(results[0].lon),
    };
  });

  // Save the pending request too, so duplicate requests share one lookup.
  geocodeCache.set(cacheKey, lookup);

  try {
    const coordinates = await lookup;
    geocodeCache.set(cacheKey, coordinates);
    return coordinates;
  } catch (error) {
    geocodeCache.delete(cacheKey);
    throw error;
  }
}
// ---- road-class heuristic ---------------------------------------------------
// OSRM's public API doesn't expose OSM highway/surface tags per step, so we infer
// a class from the road reference + typical speed. To use real OSM tags, replace
// this one function with an Overpass API lookup (blueprint: "OpenStreetMap tags").
function classifyStep(step) {
  const speed = step.duration > 0 ? (step.distance / step.duration) * 3.6 : 0;
  const ref = (step.ref || "").trim();
  const name = (step.name || "").trim();
  if (/^(NH|E\d|AH|I-|A\d|M\d|NE)/i.test(ref) || speed >= 60) return "highway";
  if (!name && !ref && speed < 25) return "track";
  return "residential";
}

function dominantClass(classDist) {
  return Object.entries(classDist).sort((a, b) => b[1] - a[1])[0]?.[0] || "residential";
}

// Group OSRM turn-by-turn steps into ~30 segments of similar length.
function buildSegments(osrmRoute) {
  const steps = osrmRoute.legs.flatMap((l) => l.steps || []);
  const totalKm = osrmRoute.distance / 1000;
  const targetKm = Math.max(3, totalKm / 30);

  const segments = [];
  let cur = null;
  const flush = () => {
    if (cur && cur.distM > 0) segments.push(cur);
    cur = null;
  };

  for (const step of steps) {
    const coords = step.geometry?.coordinates || [];
    if (!coords.length) continue;
    if (!cur) cur = { distM: 0, durS: 0, classDist: {}, start: coords[0], end: coords[0] };
    const cls = classifyStep(step);
    cur.distM += step.distance;
    cur.durS += step.duration;
    cur.classDist[cls] = (cur.classDist[cls] || 0) + step.distance;
    cur.end = coords[coords.length - 1];
    if (cur.distM / 1000 >= targetKm) flush();
  }
  flush();

  return segments.map((s) => {
    const distanceKm = s.distM / 1000;
    const avgSpeedKmh = s.durS > 0 ? distanceKm / (s.durS / 3600) : 50;
    const roadClass = dominantClass(s.classDist);
    return {
      distanceKm,
      durationMin: s.durS / 60,
      avgSpeedKmh,
      roadClass,
      // No live-traffic feed in OSRM -> compare against the class's free-flow speed.
      // With Google Directions use duration_in_traffic / duration here instead.
      speedRatio: inferSpeedRatio(avgSpeedKmh, roadClass),
      elevationChangeM: 0,
      _start: s.start, // [lng, lat]
      _end: s.end,
    };
  });
}

// Elevations (m) for [lng,lat] points, chunked to the API's 100-point limit.
async function fetchElevations(points) {
  const out = [];
  for (let i = 0; i < points.length; i += 100) {
    const chunk = points.slice(i, i + 100);
    const lat = chunk.map((p) => p[1].toFixed(5)).join(",");
    const lng = chunk.map((p) => p[0].toFixed(5)).join(",");
    const data = await getJson(`${ELEVATION()}?latitude=${lat}&longitude=${lng}`, "Elevation service");
    if (!Array.isArray(data.elevation) || data.elevation.length !== chunk.length) {
      throw new Error("Unexpected elevation response");
    }
    out.push(...data.elevation);
  }
  return out;
}

async function attachElevation(segments) {
  if (!segments.length) return { ok: false };
  const pts = [segments[0]._start, ...segments.map((s) => s._end)];
  try {
    const el = await fetchElevations(pts);
    segments.forEach((s, i) => {
      s.elevationChangeM = el[i + 1] - el[i];
    });
    return { ok: true };
  } catch (e) {
    console.warn("Elevation unavailable, assuming flat route:", e.message);
    return { ok: false };
  }
}

// Main entry: returns candidate routes (no carbon yet).
async function getRouteOptions(origin, dest) {
  const coords = `${origin.lng},${origin.lat};${dest.lng},${dest.lat}`;
  const url =
    `${OSRM()}/route/v1/driving/${coords}` +
    `?alternatives=3&overview=full&geometries=geojson&steps=true`;
  const data = await getJson(url, "Routing service");
  if (data.code !== "Ok" || !data.routes?.length) {
    throw httpError(422, "No drivable route found between those two places.");
  }

  const options = [];
  for (const r of data.routes) {
    const segments = buildSegments(r);
    if (!segments.length) continue;
    const elev = await attachElevation(segments);
    const distanceKm = segments.reduce((s, x) => s + x.distanceKm, 0);
    const durationMin = segments.reduce((s, x) => s + x.durationMin, 0);
    options.push({
      distanceKm,
      durationMin,
      avgSpeedKmh: durationMin > 0 ? distanceKm / (durationMin / 60) : 0,
      elevationAvailable: elev.ok,
      pathCoords: decimate(r.geometry.coordinates.map(([lng, lat]) => [lat, lng])),
      segments: segments.map(({ _start, _end, durationMin: _d, ...rest }) => rest),
    });
  }
  if (!options.length) throw httpError(422, "Couldn't build segments for that route.");
  return options;
}

module.exports = { geocode, getRouteOptions, buildSegments, classifyStep, ROAD_CLASSES };
