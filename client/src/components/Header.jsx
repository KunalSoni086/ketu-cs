import { Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Header({ title, onMenu }) {
  const { user } = useAuth();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-velvet/10 bg-cream/90 px-4 py-3 backdrop-blur md:px-6">
      <button onClick={onMenu} className="rounded-lg p-2 text-velvet hover:bg-velvet/5 lg:hidden" aria-label="Open menu">
        <Menu size={22} />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-xl font-semibold text-velvet md:text-2xl">{title}</h1>
        <p className="hidden text-xs text-ink/60 sm:block">{today}</p>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-velvet text-sm font-semibold text-gold">
          {(user?.name || 'A').charAt(0).toUpperCase()}
        </div>
        <span className="hidden text-sm font-medium md:block">{user?.name}</span>
      </div>
    </header>
  );
}
