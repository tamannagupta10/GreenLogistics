import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/axios.js";
import RouteManifestCard from "../components/RouteManifestCard.jsx";

// Zoom the map to fit every route returned by the backend
function FitBounds({ routes }) {
  const map = useMap();
  useEffect(() => {
    const pts = routes.flatMap((r) => r.pathCoords ?? []);
    if (pts.length) map.fitBounds(pts, { padding: [30, 30] });
  }, [routes, map]);
  return null;
}

export default function RouteMap() {
  const location = useLocation();
  const navigate = useNavigate();
  const deliveryId = location.state?.deliveryId;

  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [explanation, setExplanation] = useState("");
  const [explaining, setExplaining] = useState(false);

  useEffect(() => {
    if (!deliveryId) {
      setLoading(false);
      setErrorMsg("No delivery selected — start from New Delivery.");
      return;
    }
    api
      .post("/optimize-route", { deliveryId })
      .then((res) => setRoutes(res.data.routes ?? []))
      .catch((err) =>
        setErrorMsg(
          err.response?.data?.message ||
            "Could not fetch routes — is the backend running?"
        )
      )
      .finally(() => setLoading(false));
  }, [deliveryId]);

  const lowestCarbon = routes.reduce(
    (min, r) => (r.carbonKg < (min?.carbonKg ?? Infinity) ? r : min),
    null
  );

  // Save the chosen route to the delivery (updates dashboard + reports)
  async function handleSelect(route) {
    setSelected(route);
    setSaving(true);
    setErrorMsg("");
    try {
      const { data } = await api.post(`/delivery/${deliveryId}/select-route`, {
        label: route.label,
      });
      setSaved(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Could not save the route.");
    } finally {
      setSaving(false);
    }
  }

  async function handleExplain() {
    setExplaining(true);
    try {
      const { data } = await api.post("/ai-suggestion", {
        deliveryId,
        question:
          "Compare these routes and explain which is greenest and why, using the numbers.",
      });
      setExplanation(data.answer);
    } catch (err) {
      setExplanation(
        err.response?.data?.message || "Could not generate an explanation."
      );
    } finally {
      setExplaining(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-1">Route options</h1>
      <p className="text-slate-soft text-sm mb-8">
        Segment-by-segment carbon per option, not just distance.
      </p>

      {errorMsg && (
        <p className="text-sm text-amber-dark bg-amber/10 border border-amber rounded-sm px-4 py-3 mb-6">
          {errorMsg}
        </p>
      )}

      {saved && (
        <div className="text-sm bg-moss-light/40 border border-forest rounded-sm px-4 py-3 mb-6 flex items-center justify-between gap-4">
          <span>
            Saved <strong>{saved.optimizedRoute}</strong> —{" "}
            <span className="data-figure">{saved.totalCarbon} kg CO₂</span>
            {saved.co2Saved > 0 && (
              <>
                , saving{" "}
                <span className="data-figure">{saved.co2Saved} kg</span> vs the
                fastest route.
              </>
            )}
          </span>
          <button
            onClick={() => navigate("/dashboard")}
            className="px-3 py-1.5 rounded-sm bg-forest text-paper hover:bg-forest-light transition-colors whitespace-nowrap"
          >
            View dashboard
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="h-[420px] rounded-sm overflow-hidden border border-moss-light">
            <MapContainer
              center={[22.7196, 75.8577]}
              zoom={7}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitBounds routes={routes} />
              {routes.map((r) =>
                r.pathCoords ? (
                  <Polyline
                    key={r.label}
                    positions={r.pathCoords}
                    pathOptions={{
                      color: r === selected ? "#173C2E" : "#8FBF9F",
                      weight: r === selected ? 5 : 3,
                    }}
                  />
                ) : null
              )}
            </MapContainer>
          </div>

          {routes.length > 0 && (
            <div className="bg-white border border-moss-light rounded-sm p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold">Why these numbers?</h2>
                <button
                  onClick={handleExplain}
                  disabled={explaining}
                  className="text-sm px-3 py-1.5 rounded-sm border border-forest text-forest hover:bg-forest hover:text-paper transition-colors disabled:opacity-60"
                >
                  {explaining ? "Thinking…" : "Explain the difference"}
                </button>
              </div>
              <p className="text-sm text-ink whitespace-pre-line">
                {explanation ||
                  "Get a plain-language explanation grounded in the computed figures."}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {loading && (
            <p className="text-sm text-slate-soft">Fetching route options…</p>
          )}
          {routes.map((r) => (
            <RouteManifestCard
              key={r.label}
              route={r}
              isLowest={r === lowestCarbon}
              onSelect={saving ? undefined : handleSelect}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
