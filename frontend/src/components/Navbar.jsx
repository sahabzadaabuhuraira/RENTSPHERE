import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import BrandLogo from './BrandLogo';

const linkClass = 'text-sm font-semibold text-white hover:text-teal-300 whitespace-nowrap';

export default function Navbar() {
  const { user, logout, isStaff } = useAuth();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeAll = () => {
    setOpenMenu(false);
    setMobileOpen(false);
  };

  const handleLogout = () => {
    closeAll();
    logout();
    navigate('/login');
  };

  const staffMode = isStaff();

  return (
    <nav className="w-full bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-50">
      <div className="w-full px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 lg:gap-5 min-w-0">
          <Link to="/" onClick={closeAll} className="shrink-0">
            <BrandLogo size="sm" />
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-4 lg:gap-5">
            <Link to="/" className={linkClass}>Home</Link>
            <Link to="/catalog" className={linkClass}>Catalog</Link>
            {user && (
              <Link to="/reservations" className={linkClass}>
                {staffMode ? 'Reservations' : 'My Bookings'}
              </Link>
            )}
            {staffMode && (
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
        </div>

        {/* Desktop auth buttons */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {user ? (
            <>
              <span className="text-xs text-teal-300 font-bold uppercase max-w-[180px] truncate">
                {user.full_name} · {user.role}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-semibold whitespace-nowrap"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-white/15 whitespace-nowrap">
                Login
              </Link>
              <Link to="/register" className="px-3.5 py-1.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-sm font-semibold whitespace-nowrap">
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="md:hidden shrink-0 px-2.5 py-1.5 rounded-lg border border-slate-700 text-sm font-semibold hover:bg-slate-800"
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 space-y-2">
          <div className="flex flex-col space-y-2">
            <Link to="/" onClick={closeAll} className="py-1 text-sm font-semibold hover:text-teal-300">Home</Link>
            <Link to="/catalog" onClick={closeAll} className="py-1 text-sm font-semibold hover:text-teal-300">Catalog</Link>
            {user && (
              <Link to="/reservations" onClick={closeAll} className="py-1 text-sm font-semibold hover:text-teal-300">
                {staffMode ? 'Reservations' : 'My Bookings'}
              </Link>
            )}
            {staffMode && (
              <>
                <Link to="/manage" onClick={closeAll} className="py-1 text-sm font-semibold hover:text-teal-300">Inventory</Link>
                <Link to="/operations" onClick={closeAll} className="py-1 text-sm font-semibold hover:text-teal-300">Operations</Link>
                <Link to="/analytics" onClick={closeAll} className="py-1 text-sm font-semibold hover:text-teal-300">Analytics</Link>
                <div className="pt-1 border-t border-slate-800 space-y-1">
                  <div className="text-xs uppercase tracking-wider text-slate-400">Maintenance</div>
                  <Link to="/maintenance" onClick={closeAll} className="block py-1 pl-2 text-sm hover:text-teal-300">Schedules</Link>
                  <Link to="/maintenance/work-orders" onClick={closeAll} className="block py-1 pl-2 text-sm hover:text-teal-300">Work Orders</Link>
                  <Link to="/maintenance/pricing" onClick={closeAll} className="block py-1 pl-2 text-sm hover:text-teal-300">Pricing</Link>
                  <Link to="/maintenance/audit-logs" onClick={closeAll} className="block py-1 pl-2 text-sm hover:text-teal-300">Audit Logs</Link>
                </div>
              </>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
            {user ? (
              <div className="w-full flex items-center justify-between gap-2">
                <span className="text-xs text-teal-300 font-bold uppercase truncate">
                  {user.full_name} · {user.role}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-white/15 text-sm font-semibold"
                >
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={closeAll}
                  className="flex-1 text-center px-3 py-2 rounded-lg border border-slate-700 text-sm font-semibold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={closeAll}
                  className="flex-1 text-center px-3 py-2 rounded-lg bg-[#0d9488] text-sm font-semibold"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
