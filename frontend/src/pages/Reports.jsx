import { useEffect, useState } from "react";
import api from "../api/axios.js";

export default function Reports() {
  const [range, setRange] = useState("monthly");
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .get("/deliveries", { params: { range } })
      .then((res) => {
        setErrorMsg("");
        setDeliveries(res.data ?? []);
      })
      .catch(() =>
        setErrorMsg("Could not load deliveries — is the backend running?")
      )
      .finally(() => setLoading(false));
  }, [range]);

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-semibold">Reports</h1>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="border border-moss-light rounded-sm px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-forest"
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>
      <p className="text-slate-soft text-sm mb-8">
        Delivery history with route, distance, carbon and vehicle.
      </p>

      {errorMsg && (
        <p className="text-sm text-amber-dark bg-amber/10 border border-amber rounded-sm px-4 py-3 mb-6">
          {errorMsg}
        </p>
      )}

      <div className="bg-white border border-moss-light rounded-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-forest text-paper text-left">
              <th className="px-4 py-3 font-medium">Route</th>
              <th className="px-4 py-3 font-medium">Distance</th>
              <th className="px-4 py-3 font-medium">Carbon</th>
              <th className="px-4 py-3 font-medium">Vehicle</th>
              <th className="px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td className="px-4 py-4 text-slate-soft" colSpan={5}>
                  Loading…
                </td>
              </tr>
            )}
            {!loading && deliveries.length === 0 && (
              <tr>
                <td className="px-4 py-4 text-slate-soft" colSpan={5}>
                  No deliveries logged yet.
                </td>
              </tr>
            )}
            {deliveries.map((d) => (
              <tr key={d._id ?? d.id} className="border-t border-moss-light">
                <td className="px-4 py-3">
                  {d.pickup} → {d.destination}
                </td>
                <td className="px-4 py-3 data-figure">
                  {d.optimizedRoute ? `${d.totalDistance} km` : "—"}
                </td>
                <td className="px-4 py-3 data-figure">
                  {d.optimizedRoute ? `${d.totalCarbon} kg` : "—"}
                </td>
                <td className="px-4 py-3">{d.vehicle}</td>
                <td className="px-4 py-3 text-slate-soft">
                  {d.createdAt
                    ? new Date(d.createdAt).toLocaleDateString()
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        onClick={() => window.print()}
        className="mt-6 px-4 py-2 rounded-sm border border-forest text-forest hover:bg-forest hover:text-paper transition-colors text-sm"
      >
        Download as PDF
      </button>
    </div>
  );
}
