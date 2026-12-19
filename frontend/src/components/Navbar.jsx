import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import BrandLogo from './BrandLogo';

export default function Navbar() {
  const { user, logout, isStaff } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="w-full bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-50">
      <div className="w-full px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" />
          </Link>
          <Link to="/" className="text-sm font-semibold text-white hover:text-teal-300 transition">
            Home
          </Link>
          <Link to="/catalog" className="text-sm font-semibold text-white hover:text-teal-300 transition">
            Catalog
          </Link>
          {isStaff() && (
            <>
              <Link
                to="/manage"
                className="text-sm font-semibold text-white hover:text-teal-300 transition"
              >
                Manage Inventory &amp; Units
              </Link>
              <Link
                to="/operations"
                className="text-sm font-semibold text-white hover:text-teal-300 transition"
              >
                Operations
              </Link>
              <Link to="/maintenance" className="text-sm font-semibold text-white hover:text-teal-300 transition">
                Maintenance
              </Link>
              <Link to="/maintenance/work-orders" className="text-sm font-semibold text-white hover:text-teal-300 transition">
                Work Orders
              </Link>
              <Link to="/maintenance/pricing" className="text-sm font-semibold text-white hover:text-teal-300 transition">
                Pricing
              </Link>
              <Link to="/maintenance/audit-logs" className="text-sm font-semibold text-white hover:text-teal-300 transition">
                Audit Logs
              </Link>

            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-white">{user.full_name}</p>
                <p className="text-xs text-teal-300 uppercase font-bold">{user.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-semibold text-white transition"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-lg text-sm font-semibold text-white hover:bg-white/15 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-1.5 rounded-lg bg-[#0d9488] hover:bg-teal-700 text-white text-sm font-semibold transition"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
