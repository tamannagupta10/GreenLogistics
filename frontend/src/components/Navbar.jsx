import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="flex items-center justify-between px-6 md:px-12 py-5">
      <Link to="/" className="font-display text-lg font-semibold text-forest">
        GreenLogistics
      </Link>
      <nav className="flex items-center gap-4 text-sm">
        <Link to="/login" className="text-slate-soft hover:text-forest">
          Log in
        </Link>
        <Link
          to="/signup"
          className="px-4 py-2 rounded-sm bg-forest text-paper hover:bg-forest-light transition-colors"
        >
          Get started
        </Link>
      </nav>
    </header>
  );
}
