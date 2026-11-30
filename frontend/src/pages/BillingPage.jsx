import React, { useState, useEffect, useCallback } from 'react';
import { billingAPI, salesAPI } from '../api/client';
import { TableSkeleton } from '../components/SkeletonLoader';
import {
  Receipt,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Plus,
  DollarSign,
  X
} from 'lucide-react';

export default function BillingPage() {
  const [activeTab, setActiveTab] = useState('invoices'); // 'invoices', 'payments'
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals
  const [showGenModal, setShowGenModal] = useState(false);
  const [selectedSOForInvoice, setSelectedSOForInvoice] = useState('');
  const [payTargetInvoice, setPayTargetInvoice] = useState(null);

  // Payment Form
  const [payForm, setPayForm] = useState({
    amount: '',
    payment_method: 'BANK_TRANSFER',
    payment_reference: '',
    notes: 'Invoice installment'
  });

  const fetchData = useCallback(async (signal = null, useCache = false) => {
    setLoading(true);
    try {
      const opts = { signal, useCache };
      const [invsData, paysData, ordersData] = await Promise.all([
        billingAPI.getInvoices(opts),
        billingAPI.getPayments(opts),
        salesAPI.getSalesOrders(opts)
      ]);
      setInvoices(invsData);
      setPayments(paysData);
      const invoiceableOrders = ordersData.filter((o) =>
        ['CONFIRMED', 'PARTIALLY_SHIPPED', 'SHIPPED'].includes(o.status)
      );
      setOrders(invoiceableOrders);
      if (invoiceableOrders.length > 0 && !selectedSOForInvoice) {
        setSelectedSOForInvoice(invoiceableOrders[0].id);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to load billing records');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchData(controller.signal, true);
    return () => controller.abort();
  }, [fetchData]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowGenModal(false);
        setPayTargetInvoice(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    try {
      const res = await billingAPI.generateInvoice(selectedSOForInvoice);
      setShowGenModal(false);
      setSuccessMsg(res.message || 'Invoice generated successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to generate invoice');
    }
  };

  const openPayModal = (inv) => {
    setPayTargetInvoice(inv);
    setPayForm({
      amount: inv.balance_due,
      payment_method: 'BANK_TRANSFER',
      payment_reference: `WIRE-${Math.floor(100000 + Math.random() * 900000)}`,
      notes: 'Customer invoice settlement'
    });
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      const res = await billingAPI.recordPayment(payTargetInvoice.id, {
        amount: parseFloat(payForm.amount),
        payment_method: payForm.payment_method,
        payment_reference: payForm.payment_reference,
        notes: payForm.notes
      });
      setPayTargetInvoice(null);
      setSuccessMsg(res.message || 'Payment recorded!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to apply payment');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Billing & Payments</h2>
          <p style={styles.subtitle}>Customer Invoicing, Installment Payments & Accounts Receivable</p>
        </div>
        <button onClick={() => setShowGenModal(true)} style={styles.btnPrimary}>
          <Plus size={15} />
          <span>Generate Invoice from Order</span>
        </button>
      </div>

      {successMsg && (
        <div style={styles.alertSuccess}>
          <CheckCircle size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div style={styles.alertError}>
          <AlertCircle size={16} />
          <span>{error}</span>
          <button onClick={() => setError('')} style={styles.closeBtn}><X size={14} /></button>
        </div>
      )}

      {/* Tabs */}
      <div style={styles.tabs}>
        <button
          onClick={() => setActiveTab('invoices')}
          style={{ ...styles.tab, ...(activeTab === 'invoices' ? styles.tabActive : {}) }}
        >
          <Receipt size={16} />
          <span>Invoices ({invoices.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          style={{ ...styles.tab, ...(activeTab === 'payments' ? styles.tabActive : {}) }}
        >
          <CreditCard size={16} />
          <span>Payments Ledger ({payments.length})</span>
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} cols={9} />
      ) : (
        <div style={styles.content}>
          {activeTab === 'invoices' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Invoice Number</th>
                    <th>Sales Order</th>
                    <th>Customer</th>
                    <th>Issue Date</th>
                    <th>Due Date</th>
                    <th>Total Billed</th>
                    <th>Amount Paid</th>
                    <th>Balance Due</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td style={styles.cellCode}>{inv.invoice_number}</td>
                      <td style={styles.cellBold}>{inv.so_number}</td>
                      <td>{inv.customer_name}</td>
                      <td style={styles.cellMuted}>{inv.issue_date}</td>
                      <td style={styles.cellMuted}>{inv.due_date}</td>
                      <td style={styles.cellBold}>${parseFloat(inv.total_amount).toLocaleString()}</td>
                      <td style={styles.cellGreen}>${parseFloat(inv.amount_paid).toLocaleString()}</td>
                      <td style={{ ...styles.cellBold, color: parseFloat(inv.balance_due) > 0 ? '#f87171' : '#34d399' }}>
                        ${parseFloat(inv.balance_due).toLocaleString()}
                      </td>
                      <td>
                        <span style={{
                          ...styles.statusBadge,
                          backgroundColor:
                            inv.status === 'PAID' ? '#065f46' :
                            inv.status === 'PARTIALLY_PAID' ? '#92400e' : '#1e3a8a',
                          color:
                            inv.status === 'PAID' ? '#34d399' :
                            inv.status === 'PARTIALLY_PAID' ? '#fcd34d' : '#60a5fa'
                        }}>
                          {inv.status}
                        </span>
                      </td>
                      <td>
                        {!inv.is_fully_paid ? (
                          <button
                            onClick={() => openPayModal(inv)}
                            style={styles.btnActionPay}
                            title="Record Payment"
                          >
                            <DollarSign size={12} />
                            <span>Record Payment</span>
                          </button>
                        ) : (
                          <span style={styles.textCompleted}>Settled</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td colSpan="10" style={styles.emptyText}>No Invoices found. Generate one from a confirmed order above!</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'payments' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Payment Reference</th>
                    <th>Date</th>
                    <th>Amount Applied</th>
                    <th>Method</th>
                    <th>Recorded By</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td style={styles.cellCode}>{p.payment_reference}</td>
                      <td style={styles.cellMuted}>{p.payment_date}</td>
                      <td style={{ ...styles.cellGreen, fontWeight: '700' }}>+${parseFloat(p.amount).toLocaleString()}</td>
                      <td><span style={styles.tag}>{p.payment_method}</span></td>
                      <td style={styles.cellMuted}>{p.recorded_by_name || 'Finance Staff'}</td>
                      <td style={styles.cellMuted}>{p.notes || '-'}</td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan="6" style={styles.emptyText}>No payment records logged yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Generate Invoice */}
      {showGenModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3>Generate Customer Invoice</h3>
              <button onClick={() => setShowGenModal(false)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleGenerateInvoice} style={styles.form}>
              <div style={styles.field}>
                <label>Select Confirmed / Shipped Sales Order</label>
                <select
                  required
                  value={selectedSOForInvoice}
                  onChange={(e) => setSelectedSOForInvoice(e.target.value)}
                  style={styles.input}
                >
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.so_number} — {o.customer_name} (${parseFloat(o.total_amount).toLocaleString()} | {o.status})
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setShowGenModal(false)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnPrimary}>
                  Issue Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Record Payment */}
      {payTargetInvoice && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3>Record Payment Installment</h3>
                <p style={styles.modalSub}>
                  Invoice: <strong>{payTargetInvoice.invoice_number}</strong> ({payTargetInvoice.customer_name})
                </p>
              </div>
              <button onClick={() => setPayTargetInvoice(null)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleRecordPayment} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Remaining Balance</label>
                  <div style={styles.staticField}>
                    ${parseFloat(payTargetInvoice.balance_due).toLocaleString()}
                  </div>
                </div>
                <div style={styles.field}>
                  <label>Payment Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={payTargetInvoice.balance_due}
                    required
                    value={payForm.amount}
                    onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Payment Method</label>
                  <select
                    value={payForm.payment_method}
                    onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                    style={styles.input}
                  >
                    <option value="BANK_TRANSFER">Bank Wire Transfer</option>
                    <option value="CARD">Credit / Debit Card</option>
                    <option value="CHECK">Business Check</option>
                    <option value="CASH">Cash</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label>Payment / Bank Reference</label>
                  <input
                    type="text"
                    required
                    value={payForm.payment_reference}
                    onChange={(e) => setPayForm({ ...payForm, payment_reference: e.target.value })}
                    placeholder="e.g. WIRE-88190"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label>Notes</label>
                <textarea
                  rows="2"
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  style={styles.textarea}
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setPayTargetInvoice(null)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnConvertSubmit}>
                  Apply Payment (@transaction.atomic)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '24px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  title: {
    fontSize: '22px',
    fontWeight: '700',
    color: '#0F172A',
    margin: 0,
  },
  subtitle: {
    fontSize: '13px',
    color: '#475569',
    marginTop: '4px',
  },
  btnPrimary: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#172A54',
    color: '#ffffff',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
  },
  btnSecondary: {
    padding: '8px 14px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    color: '#334155',
    cursor: 'pointer',
    fontSize: '13px',
  },
  alertSuccess: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid #059669',
    color: '#34d399',
    padding: '10px 14px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '13px',
  },
  alertError: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid #b91c1c',
    color: '#f87171',
    padding: '10px 14px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '13px',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#f87171',
    cursor: 'pointer',
  },
  tabs: {
    display: 'flex',
    gap: '8px',
    borderBottom: '1px solid #F1F5F9',
    marginBottom: '20px',
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    color: '#475569',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
  tabActive: {
    color: '#172A54',
    borderBottom: '2px solid #172A54',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    border: '1px solid #F1F5F9',
    overflow: 'hidden',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
    textAlign: 'left',
  },
  cellBold: {
    fontWeight: '600',
    color: '#0F172A',
  },
  cellMuted: {
    color: '#475569',
    fontSize: '12px',
  },
  cellCode: {
    fontFamily: 'monospace',
    color: '#172A54',
    fontWeight: '600',
  },
  cellGreen: {
    color: '#10b981',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  btnActionPay: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#059669',
    color: '#ffffff',
    border: 'none',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    cursor: 'pointer',
    fontWeight: '500',
  },
  textCompleted: {
    color: '#10b981',
    fontSize: '12px',
    fontWeight: '500',
  },
  emptyText: {
    textAlign: 'center',
    padding: '36px',
    color: '#64748b',
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: '#475569',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    border: '1px solid #CBD5E1',
    width: '100%',
    maxWidth: '520px',
    padding: '24px',
    color: '#0F172A',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '18px',
  },
  modalSub: {
    fontSize: '12px',
    color: '#475569',
    margin: '4px 0 0',
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    color: '#475569',
    cursor: 'pointer',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  formRow: {
    display: 'flex',
    gap: '12px',
  },
  field: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '12px',
    color: '#334155',
  },
  staticField: {
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '8px 10px',
    color: '#f87171',
    fontWeight: '700',
    fontSize: '14px',
  },
  input: {
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '8px 10px',
    color: '#0F172A',
    fontSize: '13px',
    outline: 'none',
  },
  textarea: {
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '8px 10px',
    color: '#0F172A',
    fontSize: '13px',
    outline: 'none',
    resize: 'none',
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    marginTop: '10px',
  },
  btnConvertSubmit: {
    padding: '8px 16px',
    backgroundColor: '#059669',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '13px',
  },
  tag: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    fontSize: '11px',
    fontWeight: '500',
  },
};
