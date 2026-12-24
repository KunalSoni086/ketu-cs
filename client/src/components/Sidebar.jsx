import { NavLink, useNavigate } from 'react-router-dom';
import { BarChart3, Boxes, History, LayoutDashboard, LogOut, Receipt, X, Clock, Wallet, Users, Banknote } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/billing', label: 'Menu / Billing', icon: Receipt },
  { to: '/history', label: 'Billing History', icon: History },
  { to: '/inventory', label: 'Inventory', icon: Boxes, requires: 'canViewPayouts'  },
  { to: '/inventory/dashboard', label: 'Inventory Dashboard', icon: BarChart3, requires: 'canViewPayouts'  },
  { to: '/pending', label: 'Pending Payments', icon: Clock, requires: 'canViewPayouts'  },
  { to: '/expenses', label: 'Daily Expenses', icon: Wallet, requires: 'canViewPayouts'  },
  { to: '/packages', label: 'Package Customers', icon: Users },
  { to: '/payouts', label: 'Payouts', icon: Banknote, requires: 'canViewPayouts' },
];

export default function Sidebar({ open, onClose }) {
  const { logout, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      toast.error('Could not reach the server, but you have been logged out on this device.');
    }
    navigate('/login', { replace: true });
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 animate-fadeIn bg-velvet-deep/50 lg:hidden" onClick={onClose} aria-hidden="true" />
      )}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-velvet-deep text-cream transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 pb-6 pt-7">
          <div>
            <div className="font-display text-2xl font-semibold tracking-wide text-gold">KETU CAFE</div>
            <div className="mt-0.5 text-xs text-cream/60">Billing &amp; admin</div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-cream/70 hover:bg-white/10 lg:hidden" aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {/* {links.map(({ to, label, icon: Icon }) => ( */}
          {links.filter((l) => !l.requires || user?.[l.requires]).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium ${
                  isActive ? 'bg-velvet text-gold shadow-soft' : 'text-cream/80 hover:bg-white/5 hover:text-cream'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="mb-2 truncate px-4 text-xs text-cream/60">{user?.email}</div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-cream/80 hover:bg-white/5 hover:text-cream"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
