import { useState } from "react";
import api from "../api/axios.js";

const vehicleOptions = ["2W", "car-petrol", "car-diesel", "truck-diesel", "EV"];

export default function CarbonCalculator() {
  const [form, setForm] = useState({
    distanceKm: "",
    avgSpeedKmh: "",
    vehicle: vehicleOptions[1],
    roadClass: "highway",
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post("/carbon", form);
      setResult(data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not run the carbon model."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold mb-1">Carbon calculator</h1>
      <p className="text-slate-soft text-sm mb-8">
        Runs FC(v) + road-condition multiplier + grade adjustment directly —
        useful for a quick estimate outside a full route.
      </p>

      <form
        onSubmit={handleSubmit}
        className="grid sm:grid-cols-2 gap-4 mb-8 bg-white border border-moss-light rounded-sm p-6"
      >
        <div>
          <label className="text-sm text-slate-soft block mb-1">
            Distance (km)
          </label>
          <input
            type="number"
            required
            min="0"
            value={form.distanceKm}
            onChange={(e) => update("distanceKm", e.target.value)}
            className="w-full border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>
        <div>
          <label className="text-sm text-slate-soft block mb-1">
            Avg. speed (km/h)
          </label>
          <input
            type="number"
            required
            min="0"
            value={form.avgSpeedKmh}
            onChange={(e) => update("avgSpeedKmh", e.target.value)}
            className="w-full border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>
        <div>
          <label className="text-sm text-slate-soft block mb-1">
            Vehicle type
          </label>
          <select
            value={form.vehicle}
            onChange={(e) => update("vehicle", e.target.value)}
            className="w-full border border-moss-light rounded-sm px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-forest"
          >
            {vehicleOptions.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm text-slate-soft block mb-1">
            Road class
          </label>
          <select
            value={form.roadClass}
            onChange={(e) => update("roadClass", e.target.value)}
            className="w-full border border-moss-light rounded-sm px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-forest"
          >
            <option value="highway">Highway</option>
            <option value="residential">Residential</option>
            <option value="track">Track</option>
            <option value="unpaved">Unpaved</option>
          </select>
        </div>

        {error && (
          <p className="sm:col-span-2 text-sm text-red-600">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-2 mt-2 py-2 rounded-sm bg-forest text-paper hover:bg-forest-light transition-colors disabled:opacity-60"
        >
          {loading ? "Calculating…" : "Run carbon model"}
        </button>
      </form>

      {result && (
        <div className="border border-forest rounded-sm p-6 bg-white">
          <p className="text-xs uppercase tracking-wide text-slate-soft mb-2">
            Total carbon
          </p>
          <p className="data-figure text-3xl font-semibold text-forest mb-4">
            {result.totalCarbonKg} kg CO₂
          </p>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-soft">Fuel consumed</dt>
            <dd className="data-figure text-right">
              {result.totalFuel} {form.vehicle === "EV" ? "kWh" : "L"}
            </dd>
            <dt className="text-slate-soft">Road multiplier applied</dt>
            <dd className="data-figure text-right">
              {result.roadMultiplier}×
            </dd>
          </dl>
        </div>
      )}
    </div>
  );
}
