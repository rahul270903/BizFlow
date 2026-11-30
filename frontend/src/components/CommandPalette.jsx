import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Truck,
  Receipt,
  Settings,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { prefetchView } from '../api/client';

const COMMANDS = [
  { id: 'dashboard', title: 'Executive Dashboard', subtitle: 'KPIs, pipeline summary, cash collected', icon: LayoutDashboard, keywords: 'home kpi overview' },
  { id: 'crm', title: 'CRM Pipeline', subtitle: 'Leads, lead conversion, customers, opportunities', icon: Users, keywords: 'leads accounts contacts deals' },
  { id: 'inventory', title: 'Inventory & Stock Ledger', subtitle: 'Product SKUs, stock adjustments, suppliers', icon: Package, keywords: 'products warehouse stock audit' },
  { id: 'purchasing', title: 'Procurement (ERP)', subtitle: 'Purchase orders and Goods Received Notes (GRN)', icon: ShoppingCart, keywords: 'po vendor grn' },
  { id: 'sales', title: 'Sales & Fulfillment', subtitle: 'Sales orders, stock reservations, shipments', icon: Truck, keywords: 'orders shipping dispatch' },
  { id: 'billing', title: 'Billing & Finance', subtitle: 'Invoices, installment payments, receivables', icon: Receipt, keywords: 'invoices payments ar' },
  { id: 'settings', title: 'Settings & Access Control', subtitle: 'Profile, password, RBAC matrix, user management', icon: Settings, keywords: 'users roles permissions admin' },
];

export default function CommandPalette({ isOpen, onClose, onSelectView }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.keywords.includes(q)
    );
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filtered.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        onSelectView(filtered[activeIndex].id);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, filtered, activeIndex, onClose, onSelectView]);

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose} role="dialog" aria-modal="true" aria-label="Command Palette">
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.inputRow}>
          <Search size={17} color="#64748B" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, workflow, or settings..."
            style={styles.input}
          />
          <button type="button" onClick={onClose} style={styles.closeBtn} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div style={styles.list}>
          {filtered.map((cmd, idx) => {
            const Icon = cmd.icon;
            const isSelected = idx === activeIndex;
            return (
              <button
                key={cmd.id}
                type="button"
                onMouseEnter={() => {
                  setActiveIndex(idx);
                  prefetchView(cmd.id);
                }}
                onClick={() => {
                  onSelectView(cmd.id);
                  onClose();
                }}
                style={{
                  ...styles.item,
                  backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.14)' : 'transparent',
                  borderColor: isSelected ? 'rgba(59, 130, 246, 0.35)' : 'transparent',
                }}
              >
                <div style={styles.itemIcon}>
                  <Icon size={16} color={isSelected ? '#38BDF8' : '#94A3B8'} />
                </div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={styles.itemTitle}>{cmd.title}</div>
                  <div style={styles.itemSub}>{cmd.subtitle}</div>
                </div>
                {isSelected && <CornerDownLeft size={14} color="#38BDF8" />}
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div style={styles.empty}>No matching modules for "{query}"</div>
          )}
        </div>

        <div style={styles.footer}>
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(7, 11, 20, 0.72)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingTop: '12vh',
    zIndex: 2000,
  },
  modal: {
    width: '100%',
    maxWidth: '540px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '14px',
    boxShadow: '0 24px 60px rgba(23, 42, 84, 0.25)',
    overflow: 'hidden',
  },
  inputRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '14px 16px',
    borderBottom: '1px solid #E2E8F0',
  },
  input: {
    flex: 1,
    backgroundColor: 'transparent',
    border: 'none',
    color: '#0F172A',
    fontSize: '14.5px',
    outline: 'none',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#64748B',
    cursor: 'pointer',
  },
  list: {
    padding: '8px',
    maxHeight: '340px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px 12px',
    borderRadius: '9px',
    border: '1px solid transparent',
    cursor: 'pointer',
    width: '100%',
  },
  itemIcon: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: '13.5px',
    fontWeight: '600',
    color: '#0F172A',
  },
  itemSub: {
    fontSize: '12px',
    color: '#64748B',
  },
  empty: {
    padding: '28px',
    textAlign: 'center',
    fontSize: '13px',
    color: '#64748B',
  },
  footer: {
    display: 'flex',
    gap: '16px',
    padding: '10px 16px',
    borderTop: '1px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    fontSize: '11.5px',
    color: '#64748B',
  },
};
