import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, Shield, Search, Settings } from 'lucide-react';

const ROLE_COLORS = {
  ADMIN: '#EF4444',
  SALES_REP: '#3B82F6',
  PURCHASING_OFFICER: '#10B981',
  WAREHOUSE_MANAGER: '#F59E0B',
  FINANCE: '#8B5CF6',
};

const VIEW_TITLES = {
  dashboard: 'Executive Command Center',
  crm: 'CRM Pipeline',
  inventory: 'Inventory & Stock Ledger',
  purchasing: 'Procurement & Receiving',
  sales: 'Sales & Fulfillment',
  billing: 'Billing & Accounts Receivable',
  settings: 'Settings & Access Control',
};

export default function Navbar({ currentView, setCurrentView, onOpenCommand }) {
  const { user, logout } = useAuth();

  if (!user) return null;

  const roleColor = ROLE_COLORS[user.role] || '#64748B';
  const pageTitle = VIEW_TITLES[currentView] || 'Workspace';

  return (
    <header style={styles.header}>
      <div style={styles.leftSection}>
        <span style={styles.breadcrumbRoot}>BizFlow</span>
        <span style={styles.breadcrumbSep}>/</span>
        <span style={styles.pageTitle}>{pageTitle}</span>
      </div>

      <div style={styles.rightSection}>
        <button
          type="button"
          onClick={onOpenCommand}
          style={styles.searchBtn}
          title="Quick Command Search (Ctrl+K)"
        >
          <Search size={14} color="#64748B" />
          <span style={styles.searchPlaceholder}>Jump to module...</span>
          <kbd style={styles.kbd}>Ctrl K</kbd>
        </button>

        <button
          type="button"
          onClick={() => setCurrentView('settings')}
          style={styles.profileBadge}
          title="Open Profile & Access Settings"
        >
          <UserIcon size={16} color="#94A3B8" />
          <div style={styles.profileText}>
            <span style={styles.name}>
              {user.first_name || user.username} {user.last_name}
            </span>
            <div style={styles.roleRow}>
              <span style={{ ...styles.roleBadge, backgroundColor: roleColor }}>
                <Shield size={10} style={{ marginRight: 3 }} />
                {user.role}
              </span>
              {user.employee_profile && (
                <span className="tabular-nums" style={styles.empCode}>
                  {user.employee_profile.employee_code}
                </span>
              )}
            </div>
          </div>
          <Settings size={14} color="#64748B" style={{ marginLeft: 4 }} />
        </button>

        <button type="button" onClick={logout} style={styles.logoutBtn} title="Sign Out">
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}

const styles = {
  header: {
    height: '64px',
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #D5E0EE',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    position: 'sticky',
    top: 0,
    zIndex: 50,
  },
  leftSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  breadcrumbRoot: {
    fontSize: '13px',
    fontWeight: '500',
    color: '#64748B',
  },
  breadcrumbSep: {
    color: '#CBD5E1',
    fontSize: '13px',
  },
  pageTitle: {
    fontSize: '14.5px',
    fontWeight: '600',
    color: '#172A54',
  },
  rightSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  searchBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #D5E0EE',
    borderRadius: '8px',
    padding: '7px 12px',
    color: '#475569',
    fontSize: '12.5px',
    cursor: 'pointer',
  },
  searchPlaceholder: {
    color: '#64748B',
    marginRight: '12px',
  },
  kbd: {
    fontSize: '10.5px',
    fontWeight: '600',
    color: '#475569',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '4px',
    padding: '1px 6px',
    fontFamily: 'inherit',
  },
  profileBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#F8FAFC',
    padding: '5px 12px',
    borderRadius: '9px',
    border: '1px solid #D5E0EE',
    cursor: 'pointer',
    textAlign: 'left',
  },
  profileText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  name: {
    fontSize: '12.5px',
    fontWeight: '600',
    color: '#0F172A',
  },
  roleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  roleBadge: {
    fontSize: '9.5px',
    fontWeight: '700',
    color: '#FFFFFF',
    padding: '1px 6px',
    borderRadius: '4px',
    display: 'inline-flex',
    alignItems: 'center',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  empCode: {
    fontSize: '10.5px',
    color: '#64748B',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#172A54',
    color: '#FFFFFF',
    border: '1px solid #172A54',
    padding: '7px 13px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '12.5px',
    fontWeight: '500',
  },
};
