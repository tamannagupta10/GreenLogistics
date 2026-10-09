import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";

const vehicleOptions = ["2W", "car-petrol", "car-diesel", "truck-diesel", "EV"];

export default function NewDelivery() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    pickup: "",
    destination: "",
    vehicle: vehicleOptions[1],
    weight: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/delivery", form);
      // Move straight into route optimization for this delivery
      navigate("/route-map", { state: { deliveryId: data._id ?? data.id } });
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not create delivery. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-semibold mb-1">New delivery</h1>
      <p className="text-slate-soft text-sm mb-8">
        Pickup, drop-off, vehicle and weight — we'll fetch route options next.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="text-sm text-slate-soft block mb-1">
            Pickup location
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Indore warehouse"
            value={form.pickup}
            onChange={(e) => update("pickup", e.target.value)}
            className="w-full border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        <div>
          <label className="text-sm text-slate-soft block mb-1">
            Destination
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Bhopal distribution hub"
            value={form.destination}
            onChange={(e) => update("destination", e.target.value)}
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
            className="w-full border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest bg-white"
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
            Weight (kg)
          </label>
          <input
            type="number"
            required
            min="0"
            value={form.weight}
            onChange={(e) => update("weight", e.target.value)}
            className="w-full border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 py-2 rounded-sm bg-forest text-paper hover:bg-forest-light transition-colors disabled:opacity-60"
        >
          {loading ? "Saving…" : "Save & find routes"}
        </button>
      </form>
    </div>
  );
}
