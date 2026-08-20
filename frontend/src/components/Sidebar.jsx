import { NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

const links = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/delivery/new", label: "New Delivery" },
  { to: "/route-map", label: "Route Map" },
  { to: "/carbon-calculator", label: "Carbon Calculator" },
  { to: "/ai-assistant", label: "AI Assistant" },
  { to: "/reports", label: "Reports" },
  { to: "/profile", label: "Profile" },
];

export default function Sidebar() {
  const { logout } = useAuth();

  return (
    <aside className="hidden md:flex md:flex-col md:w-60 shrink-0 bg-forest text-paper h-screen sticky top-0 py-6 px-4">
      <div className="mb-10 px-2">
        <p className="font-display text-lg font-semibold tracking-tight">
          GreenLogistics
        </p>
        <p className="text-xs text-moss-light">Route carbon, made visible</p>
      </div>

      <nav className="flex-1 flex flex-col gap-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `px-3 py-2 rounded-sm text-sm transition-colors ${
                isActive
                  ? "bg-forest-light text-white"
                  : "text-moss-light hover:bg-forest-light/60 hover:text-white"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={logout}
        className="mt-6 px-3 py-2 text-sm text-left rounded-sm text-moss-light hover:bg-forest-light/60 hover:text-white transition-colors"
      >
        Log out
      </button>
    </aside>
  );
}
