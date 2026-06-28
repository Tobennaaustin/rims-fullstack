import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LuLayoutDashboard,
  LuShoppingCart,
  LuPackage,
  LuBoxes,
  LuTruck,
  LuUsers,
  LuChartColumn,
  LuUserCog,
  LuLogOut,
  LuMenu,
  LuX,
  LuChefHat,
} from 'react-icons/lu';
import { useAuth } from '@/context/AuthContext';
import { can, ROLE_LABELS, type Permission } from '@/lib/constants';
import { cn, initials } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LuLayoutDashboard;
  permission: Permission;
}

const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LuLayoutDashboard, permission: 'dashboard:read' },
  { to: '/pos', label: 'Point of Sale', icon: LuShoppingCart, permission: 'sale:create' },
  { to: '/sales', label: 'Sales', icon: LuChartColumn, permission: 'sale:read' },
  { to: '/products', label: 'Products', icon: LuPackage, permission: 'product:read' },
  { to: '/inventory', label: 'Inventory', icon: LuBoxes, permission: 'inventory:read' },
  { to: '/suppliers', label: 'Suppliers', icon: LuTruck, permission: 'supplier:manage' },
  { to: '/customers', label: 'Customers', icon: LuUsers, permission: 'customer:manage' },
  { to: '/reports', label: 'Reports', icon: LuChartColumn, permission: 'report:read' },
  { to: '/users', label: 'Users', icon: LuUserCog, permission: 'user:manage' },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV.filter((n) => can(user?.role, n.permission));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex h-full flex-col bg-espresso-900 text-white/85">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ember-600 text-white">
          <LuChefHat className="h-5 w-5" />
        </div>
        <div>
          <p className="font-display text-base font-bold leading-none text-white">RIMS</p>
          <p className="mt-1 text-[11px] uppercase tracking-wider text-white/45">Restaurant Ops</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                isActive
                  ? 'bg-white/10 text-white shadow-sm'
                  : 'text-white/65 hover:bg-white/5 hover:text-white',
              )
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ember-600/90 text-sm font-bold text-white">
            {user ? initials(user.fullName) : '?'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
            <p className="truncate text-xs text-white/50">{user ? ROLE_LABELS[user.role] : ''}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg p-2 text-white/55 transition hover:bg-white/10 hover:text-white"
            aria-label="Sign out"
          >
            <LuLogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-full">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-espresso-900/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-64">
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-espresso-900/8 bg-canvas/80 px-4 py-3 backdrop-blur lg:hidden">
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-lg p-2 text-espresso-900/70 hover:bg-espresso-900/5"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <LuX className="h-5 w-5" /> : <LuMenu className="h-5 w-5" />}
          </button>
          <span className="font-display font-bold text-espresso-900">RIMS</span>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
