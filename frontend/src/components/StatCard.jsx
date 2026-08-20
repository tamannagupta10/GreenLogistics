export default function StatCard({ label, value, unit, accent = false }) {
  return (
    <div className="bg-white border border-moss-light rounded-sm p-5">
      <p className="text-xs uppercase tracking-wide text-slate-soft mb-2">
        {label}
      </p>
      <p
        className={`data-figure text-2xl font-semibold ${
          accent ? "text-amber-dark" : "text-forest"
        }`}
      >
        {value}
        {unit && <span className="text-sm ml-1 text-slate-soft">{unit}</span>}
      </p>
    </div>
  );
}
