import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not sign up. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold mb-1">Create an account</h1>
        <p className="text-slate-soft text-sm mb-8">
          Start tracking carbon per delivery, per route.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-sm text-slate-soft block mb-1">
              Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest"
            />
          </div>
          <div>
            <label className="text-sm text-slate-soft block mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest"
            />
          </div>
          <div>
            <label className="text-sm text-slate-soft block mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 py-2 rounded-sm bg-forest text-paper hover:bg-forest-light transition-colors disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Sign up"}
          </button>
        </form>

        <p className="text-sm text-slate-soft mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-forest underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
