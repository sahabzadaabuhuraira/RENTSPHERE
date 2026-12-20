import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import BrandLogo from './BrandLogo';

const linkClass = 'text-sm font-semibold text-white hover:text-teal-300 whitespace-nowrap';

export default function Navbar() {
  const { user, logout, isStaff } = useAuth();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="w-full bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-50">
      <div className="w-full px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <Link to="/" className="shrink-0"><BrandLogo size="sm" /></Link>
          <Link to="/" className={linkClass}>Home</Link>
          <Link to="/catalog" className={linkClass}>Catalog</Link>
          {user && (
            <Link to="/reservations" className={linkClass}>
              {isStaff() ? 'Reservations' : 'My Bookings'}
            </Link>
          )}
          {isStaff() && (
            <>
              <Link to="/manage" className={linkClass}>Inventory</Link>
              <Link to="/operations" className={linkClass}>Operations</Link>
              <Link to="/analytics" className={linkClass}>Analytics</Link>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((v) => !v)}
                  className={linkClass}
                >
                  Maintenance ▾
                </button>
                {openMenu && (
                  <div
                    onClick={() => setOpenMenu(false)}
                    className="absolute left-0 mt-2 w-44 bg-slate-900 border border-slate-700 rounded-lg py-1 shadow-lg"
                  >
                    <Link to="/maintenance" className="block px-3 py-2 text-sm hover:bg-slate-800">Schedules</Link>
                    <Link to="/maintenance/work-orders" className="block px-3 py-2 text-sm hover:bg-slate-800">Work Orders</Link>
                    <Link to="/maintenance/pricing" className="block px-3 py-2 text-sm hover:bg-slate-800">Pricing</Link>
                    <Link to="/maintenance/audit-logs" className="block px-3 py-2 text-sm hover:bg-slate-800">Audit Logs</Link>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <>
              <span className="hidden sm:inline text-xs text-teal-300 font-bold uppercase">
                {user.full_name} · {user.role}
              </span>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-semibold"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-white/15">
                Login
              </Link>
              <Link to="/register" className="px-3.5 py-1.5 rounded-lg bg-[#0d9488] text-sm font-semibold">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
