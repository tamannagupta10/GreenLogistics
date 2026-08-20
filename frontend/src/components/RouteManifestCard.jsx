// Signature element: renders a route option the way a delivery manifest would —
// real computed figures in a monospace column, not a decorative "eco score".
export default function RouteManifestCard({ route, isLowest, onSelect }) {
  const {
    label,
    distanceKm,
    avgSpeedKmh,
    vehicle,
    carbonKg,
    durationMin,
  } = route;

  return (
    <div
      className={`border rounded-sm p-5 bg-white flex flex-col gap-3 ${
        isLowest ? "border-forest ring-1 ring-forest" : "border-moss-light"
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="font-display text-forest font-semibold">{label}</p>
        {isLowest && (
          <span className="text-xs font-mono px-2 py-1 bg-moss-light text-forest-dark rounded-sm">
            LOWEST CARBON
          </span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-y-2 text-sm">
        <dt className="text-slate-soft">Distance</dt>
        <dd className="data-figure text-right">{distanceKm} km</dd>

        <dt className="text-slate-soft">Avg. speed</dt>
        <dd className="data-figure text-right">{avgSpeedKmh} km/h</dd>

        <dt className="text-slate-soft">Vehicle</dt>
        <dd className="data-figure text-right">{vehicle}</dd>

        <dt className="text-slate-soft">Duration</dt>
        <dd className="data-figure text-right">{durationMin} min</dd>
      </dl>

      <div className="border-t border-moss-light pt-3 flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-wide text-slate-soft">
          Total carbon
        </span>
        <span className="data-figure text-xl font-semibold text-forest">
          {carbonKg} kg CO₂
        </span>
      </div>

      {onSelect && (
        <button
          onClick={() => onSelect(route)}
          className="mt-1 text-sm py-2 rounded-sm border border-forest text-forest hover:bg-forest hover:text-paper transition-colors"
        >
          Select this route
        </button>
      )}
    </div>
  );
}
