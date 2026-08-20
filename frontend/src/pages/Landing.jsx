import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import RouteManifestCard from "../components/RouteManifestCard.jsx";

const sampleRoutes = [
  {
    label: "Route A — Highway",
    distanceKm: 320,
    avgSpeedKmh: 78,
    vehicle: "Diesel truck",
    durationMin: 246,
    carbonKg: 210,
  },
  {
    label: "Route B — Arterial",
    distanceKm: 340,
    avgSpeedKmh: 58,
    vehicle: "Diesel truck",
    durationMin: 352,
    carbonKg: 188,
  },
];

export default function Landing() {
  return (
    <div>
      <Navbar />

      <section className="px-6 md:px-12 pt-10 pb-16 grid md:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
        <div>
          <p className="text-xs uppercase tracking-widest text-amber-dark font-mono mb-3">
            Carbon per route, not per guess
          </p>
          <h1 className="text-4xl md:text-5xl font-semibold leading-tight mb-5">
            Two routes, same delivery,
            <br /> genuinely different carbon.
          </h1>
          <p className="text-slate-soft mb-8 max-w-md">
            GreenLogistics runs real driving physics — speed, vehicle type,
            road condition, elevation — through every segment of a route,
            then has an AI explain the number in plain language.
          </p>
          <div className="flex gap-3">
            <Link
              to="/signup"
              className="px-5 py-3 rounded-sm bg-forest text-paper hover:bg-forest-light transition-colors"
            >
              Create an account
            </Link>
            <Link
              to="/login"
              className="px-5 py-3 rounded-sm border border-forest text-forest hover:bg-forest hover:text-paper transition-colors"
            >
              Log in
            </Link>
          </div>
        </div>

        <div className="grid gap-4">
          {sampleRoutes.map((route, i) => (
            <RouteManifestCard
              key={route.label}
              route={route}
              isLowest={i === 1}
            />
          ))}
          <p className="text-xs text-slate-soft font-mono">
            Sample manifest — Route B is longer but greener. The AI assistant
            explains why using these exact figures.
          </p>
        </div>
      </section>
    </div>
  );
}
