import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FileText, MessageSquare, Menu, X, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/ask', label: 'Ask', icon: MessageSquare },
];

// Mobile-only top bar; the persistent Sidebar takes over on desktop.
function AppHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const { logout } = useAuth();

  return (
    <header className="md:hidden sticky top-0 z-20 bg-surface border-b border-border shrink-0">
      <div className="h-14 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-primary flex items-center justify-center text-white">
            <FileText size={16} />
          </div>
          <span className="font-semibold text-primary">DocIntel</span>
        </div>
        <button onClick={() => setIsOpen((open) => !open)} className="p-2 text-ink-light">
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-border px-3 py-2 flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded text-sm font-medium ${
                  isActive ? 'bg-primary-subtle text-primary' : 'text-ink-light'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
          <button onClick={logout} className="flex items-center gap-3 px-3 py-2 rounded text-sm font-medium text-ink-light">
            <LogOut size={18} />
            Log out
          </button>
        </div>
      )}
    </header>
  );
}

export default AppHeader;
