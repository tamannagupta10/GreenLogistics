import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { MapContainer, TileLayer, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/axios.js";
import RouteManifestCard from "../components/RouteManifestCard.jsx";

export default function RouteMap() {
  const location = useLocation();
  const deliveryId = location.state?.deliveryId;

  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!deliveryId) {
      setLoading(false);
      setErrorMsg("No delivery selected — start from New Delivery.");
      return;
    }
    api
      .post("/optimize-route", { deliveryId })
      .then((res) => setRoutes(res.data.routes ?? []))
      .catch(() =>
        setErrorMsg("Backend not reachable yet — connect POST /optimize-route.")
      )
      .finally(() => setLoading(false));
  }, [deliveryId]);

  const lowestCarbon = routes.reduce(
    (min, r) => (r.carbonKg < (min?.carbonKg ?? Infinity) ? r : min),
    null
  );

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

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-[420px] rounded-sm overflow-hidden border border-moss-light">
          <MapContainer
            center={[22.7196, 75.8577]}
            zoom={7}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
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

        <div className="flex flex-col gap-4">
          {loading && (
            <p className="text-sm text-slate-soft">Fetching route options…</p>
          )}
          {routes.map((r) => (
            <RouteManifestCard
              key={r.label}
              route={r}
              isLowest={r === lowestCarbon}
              onSelect={setSelected}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
