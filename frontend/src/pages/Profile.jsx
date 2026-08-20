import { useAuth } from "../hooks/useAuth.js";

export default function Profile() {
  const { user } = useAuth();

  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-semibold mb-1">Profile</h1>
      <p className="text-slate-soft text-sm mb-8">Account details.</p>

      <div className="bg-white border border-moss-light rounded-sm p-6 flex flex-col gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-soft mb-1">
            Name
          </p>
          <p className="text-ink">{user?.name ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-soft mb-1">
            Email
          </p>
          <p className="text-ink">{user?.email ?? "—"}</p>
        </div>
      </div>
    </div>
  );
}
