import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Leaf,
  Bell,
  Menu,
  X,
  LogOut,
  User,
  MapPin,
  AlertTriangle,
  BarChart3,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function Navbar() {
  const { user, logout, getDashboardRoute } = useAuth();
  const { unreadCount } = useSocket() || { unreadCount: 0 };
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-brand-700 hover:bg-slate-50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg text-slate-900 tracking-tight">FoodBridge</span>
              <span className="hidden sm:block text-[10px] font-medium text-brand-700 -mt-1">
                Zero Waste • Rapid Relief
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/nearby-food" className={navLinkClass}>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4" /> Nearby Food
              </span>
            </NavLink>
            <NavLink to="/disaster-relief" className={navLinkClass}>
              <span className="inline-flex items-center gap-1 text-rose-700">
                <AlertTriangle className="w-4 h-4" /> Disaster Relief
              </span>
            </NavLink>
            <NavLink to="/history" className={navLinkClass}>
              <span className="inline-flex items-center gap-1">
                <BarChart3 className="w-4 h-4" /> Impact & History
              </span>
            </NavLink>
            <NavLink to="/chatbot" className={navLinkClass}>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="w-4 h-4" /> AI Assistant
              </span>
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
          </nav>

          {/* Right Actions */}
          <div className="hidden lg:flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to={getDashboardRoute()}
                  className="px-3.5 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition shadow-sm"
                >
                  Dashboard
                </Link>
                {user.role === 'NGO' && (
                  <Link
                    to="/ngo/beneficiaries"
                    className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Beneficiaries
                  </Link>
                )}
                <Link
                  to="/notifications"
                  className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <User className="w-4 h-4 text-brand-700" />
                  <span className="max-w-[110px] truncate">{user.fullName.split(' ')[0]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition shadow-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <NavLink to="/" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-brand-50">
            Home
          </NavLink>
          <NavLink to="/nearby-food" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-brand-50">
            Nearby Food Finder
          </NavLink>
          <NavLink to="/disaster-relief" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50">
            Disaster Relief
          </NavLink>
          <NavLink to="/history" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-brand-50">
            Impact & History
          </NavLink>
          <NavLink to="/chatbot" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-brand-50">
            FoodBridge AI Assistant
          </NavLink>
          <NavLink to="/about" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-brand-50">
            About
          </NavLink>
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
            {user ? (
              <>
                <Link to={getDashboardRoute()} onClick={() => setMobileOpen(false)} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">
                  Dashboard
                </Link>
                <Link to="/notifications" onClick={() => setMobileOpen(false)} className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium">
                  Notifications ({unreadCount})
                </Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium">
                  Profile
                </Link>
                <button onClick={handleLogout} className="px-4 py-2 rounded-lg bg-rose-50 text-rose-700 text-sm font-medium">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
