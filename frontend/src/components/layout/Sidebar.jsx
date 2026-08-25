import { NavLink } from 'react-router-dom';
import { FileText, MessageSquare, Building2, User, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/ask', label: 'Ask', icon: MessageSquare },
];

function Sidebar() {
  const { user, organization, logout } = useAuth();

  return (
    <nav className="hidden md:flex flex-col h-full w-60 shrink-0 bg-canvas border-r border-border py-6">
      <div className="px-4 mb-8 flex items-center gap-2">
        <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-white shrink-0">
          <FileText size={18} />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-primary leading-tight truncate">DocIntel</p>
          <p className="text-xs text-ink-light truncate">Enterprise Intelligence</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-1 px-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded text-sm font-medium border-l-4 transition-colors ${
                isActive
                  ? 'bg-primary-subtle text-primary border-primary'
                  : 'text-ink-light border-transparent hover:bg-surface'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </div>

      <div className="px-3 pt-4 border-t border-border">
        <div className="flex items-center gap-2 px-3 py-1.5 text-sm text-ink-light">
          <Building2 size={16} className="shrink-0" />
          <span className="truncate">{organization?.name}</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 text-sm text-ink">
          <User size={16} className="shrink-0" />
          <span className="truncate">{user?.name}</span>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 mt-1 rounded text-sm font-medium text-ink-light hover:bg-surface transition-colors"
        >
          <LogOut size={18} />
          Log out
        </button>
      </div>
    </nav>
  );
}

export default Sidebar;
