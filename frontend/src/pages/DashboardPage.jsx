import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { commonAPI } from '../api/client';
import { KPISkeletonGrid } from '../components/SkeletonLoader';
import {
  TrendingUp,
  Package,
  ShoppingCart,
  Truck,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Shield,
  Layers,
  Users
} from 'lucide-react';

export default function DashboardPage({ setCurrentView }) {
  const { user } = useAuth();
  const profile = user.employee_profile || {};
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    async function loadKPIs() {
      try {
        const data = await commonAPI.getKPIs({ signal: controller.signal, useCache: true });
        setKpis(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Failed to load KPIs:', err);
        }
      } finally {
        setLoading(false);
      }
    }
    loadKPIs();
    return () => controller.abort();
  }, []);

  return (
    <div style={styles.container}>
      {/* Welcome Banner */}
      <div style={styles.banner}>
        <div>
          <span style={styles.bannerTag}>Enterprise Command Center</span>
          <h2 style={styles.bannerTitle}>
            Welcome back, {user.first_name || user.username}!
          </h2>
          <p style={styles.bannerSubtitle}>
            Logged in as <strong>{user.get_role_display || user.role}</strong> ({profile.job_title || profile.department || 'Executive'}). System state synchronized across CRM, ERP, and Finance.
          </p>
        </div>
        <div style={styles.statusPill}>
          <CheckCircle2 size={16} color="#10b981" />
          <span>PostgreSQL 18 ACID Engine Active</span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      {loading || !kpis ? (
        <KPISkeletonGrid />
      ) : (
        <div style={styles.kpiGrid}>
          {/* Card 1: CRM Pipeline */}
          <div style={styles.kpiCard} onClick={() => setCurrentView && setCurrentView('crm')}>
            <div style={styles.kpiHeader}>
              <span style={styles.kpiLabel}>Sales Pipeline</span>
              <div style={{ ...styles.kpiIconBox, backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                <TrendingUp size={18} />
              </div>
            </div>
            <div style={styles.kpiValue}>${parseFloat(kpis.crm.pipeline_value).toLocaleString()}</div>
            <div style={styles.kpiMeta}>
              <span>{kpis.crm.open_deals_count} Open Deals</span> • <span style={styles.textGreen}>{kpis.crm.lead_conv_rate}% Lead Win Rate</span>
            </div>
          </div>

          {/* Card 2: Inventory Available */}
          <div style={styles.kpiCard} onClick={() => setCurrentView && setCurrentView('inventory')}>
            <div style={styles.kpiHeader}>
              <span style={styles.kpiLabel}>Warehouse Stock</span>
              <div style={{ ...styles.kpiIconBox, backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                <Package size={18} />
              </div>
            </div>
            <div style={styles.kpiValue}>{kpis.inventory.total_available} units</div>
            <div style={styles.kpiMeta}>
              <span>{kpis.inventory.total_on_hand} On Hand</span> • <span style={{ color: '#f59e0b' }}>{kpis.inventory.total_reserved} Reserved</span>
            </div>
          </div>

          {/* Card 3: Pending Inbound Procurement */}
          <div style={styles.kpiCard} onClick={() => setCurrentView && setCurrentView('purchasing')}>
            <div style={styles.kpiHeader}>
              <span style={styles.kpiLabel}>Inbound Procurement</span>
              <div style={{ ...styles.kpiIconBox, backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                <ShoppingCart size={18} />
              </div>
            </div>
            <div style={styles.kpiValue}>{kpis.procurement.pending_pos_count} Open POs</div>
            <div style={styles.kpiMeta}>
              <span>${parseFloat(kpis.procurement.committed_procurement_val).toLocaleString()} Committed Supply</span>
            </div>
          </div>

          {/* Card 4: Accounts Receivable & Cash */}
          <div style={styles.kpiCard} onClick={() => setCurrentView && setCurrentView('billing')}>
            <div style={styles.kpiHeader}>
              <span style={styles.kpiLabel}>Cash Collected</span>
              <div style={{ ...styles.kpiIconBox, backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>
                <DollarSign size={18} />
              </div>
            </div>
            <div style={styles.kpiValue}>${parseFloat(kpis.finance.total_revenue_collected).toLocaleString()}</div>
            <div style={styles.kpiMeta}>
              <span>AR Pending: <strong style={{ color: parseFloat(kpis.finance.total_receivables) > 0 ? '#f87171' : '#34d399' }}>${parseFloat(kpis.finance.total_receivables).toLocaleString()}</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* Main Split Section */}
      <div style={styles.splitGrid}>
        {/* Module Fast-Access Hub */}
        <div style={styles.hubCard}>
          <h3 style={styles.hubTitle}>BizFlow Integrated Subsystems</h3>
          <p style={styles.hubSubtitle}>Click any domain module to jump directly to its workflows:</p>

          <div style={styles.moduleList}>
            <div style={styles.moduleItem} onClick={() => setCurrentView && setCurrentView('crm')}>
              <div style={{ ...styles.modIcon, color: '#3b82f6' }}><Users size={20} /></div>
              <div style={styles.modInfo}>
                <div style={styles.modName}>CRM Pipeline</div>
                <div style={styles.modDesc}>Lead-to-Customer conversion, Contacts, Deal pipeline</div>
              </div>
              <ArrowRight size={16} color="#64748b" />
            </div>

            <div style={styles.moduleItem} onClick={() => setCurrentView && setCurrentView('inventory')}>
              <div style={{ ...styles.modIcon, color: '#10b981' }}><Package size={20} /></div>
              <div style={styles.modInfo}>
                <div style={styles.modName}>Inventory & Ledger</div>
                <div style={styles.modDesc}>Product master, physical counts, immutable audit trail</div>
              </div>
              <ArrowRight size={16} color="#64748b" />
            </div>

            <div style={styles.moduleItem} onClick={() => setCurrentView && setCurrentView('purchasing')}>
              <div style={{ ...styles.modIcon, color: '#f59e0b' }}><ShoppingCart size={20} /></div>
              <div style={styles.modInfo}>
                <div style={styles.modName}>Procurement (ERP)</div>
                <div style={styles.modDesc}>Purchase orders, vendor tracking, Goods Received Notes (GRN)</div>
              </div>
              <ArrowRight size={16} color="#64748b" />
            </div>

            <div style={styles.moduleItem} onClick={() => setCurrentView && setCurrentView('sales')}>
              <div style={{ ...styles.modIcon, color: '#06b6d4' }}><Truck size={20} /></div>
              <div style={styles.modInfo}>
                <div style={styles.modName}>Sales & Fulfillment</div>
                <div style={styles.modDesc}>Sales orders, stock reservation, carrier dispatch</div>
              </div>
              <ArrowRight size={16} color="#64748b" />
            </div>

            <div style={styles.moduleItem} onClick={() => setCurrentView && setCurrentView('billing')}>
              <div style={{ ...styles.modIcon, color: '#8b5cf6' }}><DollarSign size={20} /></div>
              <div style={styles.modInfo}>
                <div style={styles.modName}>Billing & Finance</div>
                <div style={styles.modDesc}>Customer invoices, installment payments, receivables</div>
              </div>
              <ArrowRight size={16} color="#64748b" />
            </div>
          </div>
        </div>

        {/* Operational Security & Identity */}
        <div style={styles.sideCard}>
          <h3 style={styles.hubTitle}>User & Security Profile</h3>
          <div style={styles.userBox}>
            <div style={styles.userAvatar}>
              {user.first_name?.[0] || user.username[0].toUpperCase()}
            </div>
            <div>
              <div style={styles.userName}>{user.first_name} {user.last_name}</div>
              <div style={styles.userEmail}>{user.email}</div>
              <div style={styles.roleBadge}>
                <Shield size={12} style={{ marginRight: 4 }} />
                {user.role}
              </div>
            </div>
          </div>

          <div style={styles.specBox}>
            <div style={styles.specTitle}>Architectural Highlights:</div>
            <ul style={styles.specList}>
              <li><strong>Zero Float Math:</strong> Currency uses PostgreSQL <code>NUMERIC(12,2)</code> and Python <code>Decimal</code>.</li>
              <li><strong>ACID Guarantees:</strong> Cross-table mutations wrapped in <code>@transaction.atomic</code>.</li>
              <li><strong>Concurrency Safe:</strong> Stock reservations lock rows via <code>select_for_update()</code> in sorted product order to prevent deadlocks.</li>
              <li><strong>Immutable Audit:</strong> <code>stock_movements</code> ledger is append-only.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '24px',
  },
  banner: {
    backgroundColor: '#172A54',
    border: '1px solid #1E3A6D',
    borderRadius: '14px',
    padding: '24px 28px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    boxShadow: '0 8px 24px rgba(23, 42, 84, 0.14)',
  },
  bannerTag: {
    fontSize: '11px',
    fontWeight: '700',
    color: '#38BDF8',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  bannerTitle: {
    fontSize: '22px',
    fontWeight: '700',
    color: '#FFFFFF',
    margin: '4px 0 6px',
  },
  bannerSubtitle: {
    fontSize: '13px',
    color: '#CBD5E1',
    margin: 0,
  },
  statusPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    border: '1px solid rgba(16, 185, 129, 0.35)',
    color: '#6EE7B7',
    fontSize: '12px',
    fontWeight: '500',
    padding: '8px 14px',
    borderRadius: '9999px',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #D5E0EE',
    borderRadius: '12px',
    padding: '20px',
    cursor: 'pointer',
    boxShadow: '0 2px 10px rgba(23, 42, 84, 0.04)',
    transition: 'transform 0.2s, border-color 0.2s',
  },
  kpiHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  kpiLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  kpiIconBox: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: '6px',
  },
  kpiMeta: {
    fontSize: '12px',
    color: '#64748B',
  },
  textGreen: {
    color: '#059669',
    fontWeight: '600',
  },
  splitGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '20px',
  },
  hubCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #D5E0EE',
    borderRadius: '14px',
    padding: '24px',
    boxShadow: '0 2px 10px rgba(23, 42, 84, 0.04)',
  },
  hubTitle: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 6px',
  },
  hubSubtitle: {
    fontSize: '13px',
    color: '#475569',
    marginBottom: '18px',
  },
  moduleList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  moduleItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    backgroundColor: '#F8FAFC',
    borderRadius: '10px',
    border: '1px solid #E2E8F0',
    cursor: 'pointer',
    transition: 'background 0.2s',
  },
  modIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: '14px',
  },
  modInfo: {
    flex: 1,
  },
  modName: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#0F172A',
  },
  modDesc: {
    fontSize: '12px',
    color: '#64748B',
    marginTop: '2px',
  },
  sideCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #D5E0EE',
    borderRadius: '14px',
    padding: '24px',
    boxShadow: '0 2px 10px rgba(23, 42, 84, 0.04)',
  },
  userBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '16px 0',
    borderBottom: '1px solid #E2E8F0',
    marginBottom: '16px',
  },
  userAvatar: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    backgroundColor: '#172A54',
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '18px',
  },
  userName: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#0F172A',
  },
  userEmail: {
    fontSize: '12px',
    color: '#64748B',
    marginBottom: '6px',
  },
  roleBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    fontSize: '10px',
    fontWeight: '700',
    backgroundColor: '#E0E7FF',
    color: '#1E3A6D',
    padding: '2px 8px',
    borderRadius: '4px',
    textTransform: 'uppercase',
  },
  specBox: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    padding: '14px',
  },
  specTitle: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#172A54',
    marginBottom: '8px',
    textTransform: 'uppercase',
  },
  specList: {
    fontSize: '12px',
    color: '#475569',
    paddingLeft: '16px',
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  loading: {
    padding: '40px',
    textAlign: 'center',
    color: '#94a3b8',
  },
};
