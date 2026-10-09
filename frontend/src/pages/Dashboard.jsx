import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
} from "chart.js";
import api from "../api/axios.js";
import StatCard from "../components/StatCard.jsx";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip);

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api
      .get("/dashboard")
      .then((res) => setSummary(res.data))
      .catch(() =>
        setErrorMsg("Could not load the dashboard — is the backend running?")
      )
      .finally(() => setLoading(false));
  }, []);

  const chartData = {
    labels: summary?.monthlyTrend?.map((m) => m.month) ?? [],
    datasets: [
      {
        label: "Carbon (kg CO₂)",
        data: summary?.monthlyTrend?.map((m) => m.carbonKg) ?? [],
        borderColor: "#173C2E",
        backgroundColor: "#8FBF9F",
        tension: 0.3,
      },
    ],
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-1">Dashboard</h1>
      <p className="text-slate-soft text-sm mb-8">
        Overview of deliveries, emissions, and monthly trend.
      </p>

      {errorMsg && (
        <p className="text-sm text-amber-dark bg-amber/10 border border-amber rounded-sm px-4 py-3 mb-6">
          {errorMsg}
        </p>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <StatCard
          label="Total deliveries"
          value={loading ? "…" : summary?.totalDeliveries ?? 0}
        />
        <StatCard
          label="Total carbon"
          value={loading ? "…" : summary?.totalCarbonKg ?? 0}
          unit="kg CO₂"
          accent
        />
        <StatCard
          label="Avg. emissions / delivery"
          value={loading ? "…" : summary?.avgEmissionsKg ?? 0}
          unit="kg CO₂"
        />
        <StatCard
          label="CO₂ saved via optimization"
          value={loading ? "…" : summary?.co2SavedKg ?? 0}
          unit="kg CO₂"
        />
      </div>

      <div className="bg-white border border-moss-light rounded-sm p-6">
        <h2 className="text-lg font-semibold mb-4">Monthly carbon trend</h2>
        {summary?.monthlyTrend?.length ? (
          <Line data={chartData} />
        ) : (
          <p className="text-sm text-slate-soft">
            No trend data yet — will populate once deliveries are logged.
          </p>
        )}
      </div>
    </div>
  );
}
