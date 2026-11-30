import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';
import {
  LayoutDashboard,
  Package,
  Users,
  Building2,
  ShoppingCart,
  Truck,
  FileText,
  LogOut,
  ShieldAlert,
} from 'lucide-react';

export const AppLayout = () => {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, show: true },
    { label: 'Inventory', path: '/inventory', icon: Package, show: true },
    { label: 'Customers', path: '/customers', icon: Users, show: hasRole('SALES_REP', 'ADMIN') },
    { label: 'Suppliers', path: '/suppliers', icon: Building2, show: hasRole('PURCHASING_OFFICER', 'ADMIN') },
    { label: 'Sales Orders', path: '/sales-orders', icon: ShoppingCart, show: true },
    { label: 'Purchase Orders', path: '/purchase-orders', icon: Truck, show: true },
    { label: 'Invoices', path: '/invoices', icon: FileText, show: hasRole('FINANCE', 'SALES_REP', 'ADMIN') },
  ];

  const roleBadgeVariant = {
    ADMIN: 'danger',
    SALES_REP: 'info',
    PURCHASING_OFFICER: 'warning',
    WAREHOUSE_MANAGER: 'success',
    FINANCE: 'neutral',
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white shadow-md">
              B
            </div>
            <span className="font-bold text-lg tracking-tight text-white">BizFlow</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.filter((i) => i.show).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 mr-3 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <div className="overflow-hidden">
              <div className="text-sm font-medium text-white truncate">
                {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username}
              </div>
              <Badge variant={roleBadgeVariant[user?.role] || 'neutral'} className="mt-1">
                {user?.role?.replace('_', ' ')}
              </Badge>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8">
          <h2 className="text-sm font-semibold text-slate-700 tracking-wide uppercase">
            Operations Management System
          </h2>
          <div className="text-xs text-slate-500 font-mono">
            Connected: {user?.username}
          </div>
        </header>

        <main className="flex-1 p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
