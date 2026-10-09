// End-to-end API test: fake DB models + canned OSRM/Nominatim/elevation responses.
process.env.JWT_SECRET = "test-secret";
const test = require("node:test");
const assert = require("node:assert");
const { makeModel } = require("./helpers/fakeModel");

// inject fake models BEFORE the app loads
const path = require("path");
const inject = (name) => {
  const p = require.resolve(path.join("..", "models", name));
  require.cache[p] = { id: p, filename: p, loaded: true, exports: makeModel() };
};
["User", "Delivery", "VehicleProfile"].forEach(inject);

// ---- canned external APIs ----
function step(distance, duration, ref, coords) {
  return { distance, duration, ref, name: ref || "", geometry: { coordinates: coords } };
}
function osrmRoute(kind) {
  // two alternatives: "fast hilly highway" vs "slower flat state road"
  const hw = kind === "A";
  const steps = [];
  for (let i = 0; i < 12; i++) {
    const lng = 75.8 + i * 0.05 + (hw ? 0 : 0.01), lat = 22.7 + i * 0.04;
    steps.push(step(hw ? 26000 : 28000, hw ? 1100 : 1800, hw ? "NH 52" : "SH 18", [[lng, lat], [lng + 0.05, lat + 0.04]]));
  }
  const geometry = { coordinates: steps.flatMap((s) => s.geometry.coordinates) };
  return {
    distance: steps.reduce((s, x) => s + x.distance, 0),
    duration: steps.reduce((s, x) => s + x.duration, 0),
    geometry, legs: [{ steps }],
  };
}
global.fetch = async (url) => {
  const u = String(url);
  const json = (b) => ({ ok: true, status: 200, json: async () => b });
  if (u.includes("nominatim")) return json([{ lat: "22.7196", lon: "75.8577" }]);
  if (u.includes("/route/v1/")) return json({ code: "Ok", routes: [osrmRoute("A"), osrmRoute("B")] });
  if (u.includes("open-meteo")) {
    const n = new URL(u).searchParams.get("latitude").split(",").length;
    const hilly = u.includes("75.80000") ? 1 : 0; // first request = route A -> climb
    return json({ elevation: Array.from({ length: n }, (_, i) => 500 + (hilly ? i * 40 : 0)) });
  }
  throw new Error("unexpected fetch " + u);
};

const app = require("../app");
let server, base, token;

test.before(async () => {
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const http = require("http");
function httpRequest(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method: opts.method, headers: opts.headers }, (res) => {
      let b = ""; res.on("data", (c) => (b += c));
      res.on("end", () => resolve({ status: res.statusCode, data: JSON.parse(b) }));
    });
    req.on("error", reject);
    if (opts.body) req.write(opts.body);
    req.end();
  });
}
const call = (method, p, body, auth = true) =>
  httpRequest(base + p, {
    method,
    headers: { "Content-Type": "application/json", ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });

test("auth: signup validates, signs up, logs in, rejects bad password", async () => {
  assert.equal((await call("POST", "/signup", { name: "A", email: "bad", password: "12345678" }, false)).status, 400);
  const s = await call("POST", "/signup", { name: "Atharv", email: "A@x.com", password: "password1" }, false);
  assert.equal(s.status, 201);
  assert.equal((await call("POST", "/signup", { name: "A", email: "a@x.com", password: "password1" }, false)).status, 409);
  assert.equal((await call("POST", "/login", { email: "a@x.com", password: "nope" }, false)).status, 401);
  const l = await call("POST", "/login", { email: "a@x.com", password: "password1" }, false);
  assert.equal(l.status, 200);
  token = l.data.token;
  assert.ok(token && l.data.user.email === "a@x.com");
});

test("protected routes need a token", async () => {
  assert.equal((await call("GET", "/dashboard", null, false)).status, 401);
});

test("carbon calculator endpoint", async () => {
  const r = await call("POST", "/carbon", { distanceKm: 100, avgSpeedKmh: 60, vehicle: "car-petrol", roadClass: "highway" });
  assert.equal(r.status, 200);
  assert.ok(r.data.totalCarbonKg > 0 && r.data.roadMultiplier >= 1);
  assert.equal((await call("POST", "/carbon", { distanceKm: 100, avgSpeedKmh: 60, vehicle: "spaceship" })).status, 400);
});

let deliveryId, routes;
test("delivery -> optimize-route -> select -> dashboard/deliveries -> ai", async () => {
  const d = await call("POST", "/delivery", { pickup: "Indore", destination: "Bhopal", vehicle: "truck-diesel", weight: 5000 });
  assert.equal(d.status, 201);
  deliveryId = d.data._id;

  const o = await call("POST", "/optimize-route", { deliveryId });
  assert.equal(o.status, 200, JSON.stringify(o.data));
  routes = o.data.routes;
  assert.equal(routes.length, 2);
  for (const r of routes) {
    assert.ok(r.carbonKg > 0 && r.segments.length > 0 && r.pathCoords.length > 0 && r.label);
    const sum = r.segments.reduce((s, x) => s + x.carbon, 0);
    assert.ok(Math.abs(sum - r.carbonKg) < 0.1, "route carbon = sum of segments");
  }
  console.log("   ", routes.map((r) => `${r.label}: ${r.distanceKm}km ${r.avgSpeedKmh}km/h ${r.carbonKg}kg`).join(" | "));
  assert.notEqual(routes[0].carbonKg, routes[1].carbonKg, "routes differ in carbon");

  const best = routes.reduce((m, r) => (r.carbonKg < m.carbonKg ? r : m));
  const sel = await call("POST", `/delivery/${deliveryId}/select-route`, { label: best.label });
  assert.equal(sel.status, 200);
  assert.equal((await call("POST", `/delivery/${deliveryId}/select-route`, { label: "nope" })).status, 400);

  const dash = await call("GET", "/dashboard");
  assert.equal(dash.data.totalDeliveries, 1);
  assert.equal(dash.data.totalCarbonKg, best.carbonKg);
  assert.equal(dash.data.monthlyTrend.length, 1);

  const list = await call("GET", "/deliveries?range=weekly");
  assert.equal(list.data.length, 1);
  assert.equal(list.data[0].totalCarbon, best.carbonKg);

  const ai = await call("POST", "/ai-suggestion", { question: "Why is the best route greener?" });
  assert.equal(ai.status, 200);
  assert.equal(ai.data.source, "rule-based"); // no API key in test
  console.log("   AI:", ai.data.answer);
  assert.ok(ai.data.answer.includes(String(best.carbonKg)));
});

test("another user cannot touch my delivery", async () => {
  const s = await call("POST", "/signup", { name: "B", email: "b@x.com", password: "password2" }, false);
  const saved = token; token = s.data.token;
  assert.equal((await call("POST", "/optimize-route", { deliveryId })).status, 404);
  assert.equal((await call("GET", "/deliveries")).data.length, 0);
  token = saved;
});
