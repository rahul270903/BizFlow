import React from 'react';
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Truck,
  Receipt,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { prefetchView } from '../api/client';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'CRM & Sales',
    items: [
      { id: 'crm', label: 'CRM Pipeline', icon: Users },
      { id: 'sales', label: 'Sales & Fulfillment', icon: Truck },
    ],
  },
  {
    label: 'ERP & Finance',
    items: [
      { id: 'inventory', label: 'Inventory & Stock', icon: Package },
      { id: 'purchasing', label: 'Procurement (ERP)', icon: ShoppingCart },
      { id: 'billing', label: 'Billing & Finance', icon: Receipt },
    ],
  },
  {
    label: 'Administration',
    items: [
      { id: 'settings', label: 'Settings & Access', icon: Settings },
    ],
  },
];

export default function Sidebar({ currentView, setCurrentView, userRole }) {
  return (
    <aside style={styles.sidebar} aria-label="Primary Navigation">
      {/* Top-left clickable BizFlow Logo -> resets to Dashboard */}
      <button
        type="button"
        onClick={() => setCurrentView('dashboard')}
        onMouseEnter={() => prefetchView('dashboard')}
        style={styles.brandButton}
        title="Return to Dashboard"
      >
        <img
          src="/bizflow-logo.jpg"
          alt="BizFlow"
          style={styles.logoImg}
        />
        <div style={styles.brandText}>
          <span style={styles.brandName}>
            Biz<span style={{ color: '#38BDF8' }}>Flow</span>
          </span>
          <span style={styles.brandSub}>CRM & ERP SUITE</span>
        </div>
      </button>

      {/* Scrollable Navigation Groups */}
      <nav style={styles.navScroll}>
        {NAV_GROUPS.map((group) => (
          <div key={group.label} style={styles.group}>
            <div style={styles.groupLabel}>{group.label}</div>
            <div style={styles.groupItems}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentView(item.id)}
                    onMouseEnter={() => prefetchView(item.id)}
                    onFocus={() => prefetchView(item.id)}
                    style={{
                      ...styles.navItem,
                      ...(isActive ? styles.navItemActive : {}),
                    }}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon
                      size={17}
                      strokeWidth={isActive ? 2.2 : 1.75}
                      color={isActive ? '#38BDF8' : '#94A3B8'}
                    />
                    <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>
                    {item.id === 'settings' && userRole === 'ADMIN' && (
                      <span style={styles.adminDot} title="Admin Access Control Enabled" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Status */}
      <div style={styles.sidebarFooter}>
        <ShieldCheck size={14} color="#10B981" />
        <span>RBAC Enforced · v1.0</span>
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    width: '248px',
    flexShrink: 0,
    height: '100vh',
    position: 'sticky',
    top: 0,
    backgroundColor: '#172A54',
    borderRight: '1px solid #1E3A6D',
    display: 'flex',
    flexDirection: 'column',
  },
  brandButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px 18px',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
    cursor: 'pointer',
    textAlign: 'left',
    width: '100%',
  },
  logoImg: {
    width: '36px',
    height: '36px',
    borderRadius: '9px',
    objectFit: 'cover',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    flexShrink: 0,
  },
  brandText: {
    display: 'flex',
    flexDirection: 'column',
  },
  brandName: {
    fontSize: '17px',
    fontWeight: '700',
    color: '#F8FAFC',
    letterSpacing: '-0.02em',
    lineHeight: 1.1,
  },
  brandSub: {
    fontSize: '10px',
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: '0.08em',
    marginTop: '2px',
  },
  navScroll: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  group: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  groupLabel: {
    fontSize: '10.5px',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: '#64748B',
    padding: '0 10px',
  },
  groupItems: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    width: '100%',
    padding: '9px 12px',
    borderRadius: '8px',
    backgroundColor: 'transparent',
    border: '1px solid transparent',
    color: '#94A3B8',
    fontSize: '13.5px',
    fontWeight: '500',
    cursor: 'pointer',
  },
  navItemActive: {
    backgroundColor: '#1E3A6D',
    borderColor: 'rgba(56, 189, 248, 0.35)',
    color: '#FFFFFF',
    fontWeight: '600',
  },
  adminDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#38BDF8',
  },
  sidebarFooter: {
    padding: '12px 16px',
    borderTop: '1px solid rgba(255, 255, 255, 0.12)',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '11.5px',
    color: '#CBD5E1',
    fontWeight: '500',
  },
};
