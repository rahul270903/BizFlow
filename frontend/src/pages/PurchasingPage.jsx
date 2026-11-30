import React, { useState, useEffect, useCallback } from 'react';
import { purchasingAPI, inventoryAPI } from '../api/client';
import { TableSkeleton } from '../components/SkeletonLoader';
import {
  ShoppingCart,
  CheckCircle,
  AlertCircle,
  Plus,
  Send,
  PackageCheck,
  X,
  FileText
} from 'lucide-react';

export default function PurchasingPage() {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'receipts'
  const [orders, setOrders] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals
  const [showCreatePO, setShowCreatePO] = useState(false);
  const [receiveTargetPO, setReceiveTargetPO] = useState(null);

  // Forms
  const [newPO, setNewPO] = useState({
    supplier: '',
    expected_delivery_date: '',
    notes: '',
    items: [{ product: '', quantity_ordered: 50, unit_cost: 0 }]
  });

  const [receiveForm, setReceiveForm] = useState({
    notes: 'Warehouse delivery intake',
    items: []
  });

  const fetchData = useCallback(async (signal = null, useCache = false) => {
    setLoading(true);
    try {
      const opts = { signal, useCache };
      const [posData, grnsData, supsData, prodsData] = await Promise.all([
        purchasingAPI.getPurchaseOrders(opts),
        purchasingAPI.getPurchaseReceipts(opts),
        inventoryAPI.getSuppliers(opts),
        inventoryAPI.getProducts(opts)
      ]);
      setOrders(posData);
      setReceipts(grnsData);
      setSuppliers(supsData);
      setProducts(prodsData);
      if (supsData.length > 0 && !newPO.supplier) {
        setNewPO((prev) => ({
          ...prev,
          supplier: supsData[0].id,
          items: [{ product: prodsData[0]?.id || '', quantity_ordered: 50, unit_cost: prodsData[0]?.cost_price || 0 }]
        }));
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to load procurement data');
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
        setShowCreatePO(false);
        setReceiveTargetPO(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleCreatePO = async (e) => {
    e.preventDefault();
    try {
      await purchasingAPI.createPurchaseOrder(newPO);
      setShowCreatePO(false);
      setSuccessMsg('DRAFT Purchase Order created successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Error creating Purchase Order');
    }
  };

  const handleSubmitPO = async (poId) => {
    const prevOrders = orders;
    // Optimistic UI update
    setOrders((list) =>
      list.map((o) => (o.id === poId ? { ...o, status: 'ORDERED' } : o))
    );
    try {
      const res = await purchasingAPI.submitPurchaseOrder(poId);
      setSuccessMsg(res.message || 'Purchase Order submitted!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setOrders(prevOrders); // Rollback on error
      setError(err.message || 'Failed to submit Purchase Order');
    }
  };

  const openReceiveModal = (po) => {
    setReceiveTargetPO(po);
    const initialItems = (po.items || []).map((item) => ({
      purchase_order_item: item.id,
      product_sku: item.product_sku,
      product_name: item.product_name,
      quantity_ordered: item.quantity_ordered,
      quantity_received_so_far: item.quantity_received,
      quantity_pending: item.quantity_pending,
      quantity_received: item.quantity_pending // Default to remaining pending
    }));
    setReceiveForm({
      notes: 'Warehouse freight intake',
      items: initialItems
    });
  };

  const handleReceiveGoods = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        notes: receiveForm.notes,
        items: receiveForm.items.map((i) => ({
          purchase_order_item: i.purchase_order_item,
          quantity_received: parseInt(i.quantity_received, 10)
        }))
      };
      const res = await purchasingAPI.receiveGoods(receiveTargetPO.id, payload);
      setReceiveTargetPO(null);
      setSuccessMsg(res.message || 'Delivery confirmed & inventory updated!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to confirm delivery');
    }
  };

  const addItemRow = () => {
    const firstProd = products[0];
    setNewPO((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { product: firstProd?.id || '', quantity_ordered: 20, unit_cost: firstProd?.cost_price || 0 }
      ]
    }));
  };

  return (
    <div style={styles.container}>
      {/* Top Header */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Procurement & Goods Receiving</h2>
          <p style={styles.subtitle}>
            Inbound Supply Orders, Partial Goods Receipt & Inventory Intake
          </p>
        </div>
        <button onClick={() => setShowCreatePO(true)} style={styles.btnPrimary}>
          <Plus size={15} />
          <span>New Purchase Order</span>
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
          onClick={() => setActiveTab('orders')}
          style={{ ...styles.tab, ...(activeTab === 'orders' ? styles.tabActive : {}) }}
        >
          <ShoppingCart size={16} />
          <span>Purchase Orders ({orders.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('receipts')}
          style={{ ...styles.tab, ...(activeTab === 'receipts' ? styles.tabActive : {}) }}
        >
          <PackageCheck size={16} />
          <span>Goods Received Notes (GRN) ({receipts.length})</span>
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} cols={8} />
      ) : (
        <div style={styles.content}>
          {/* TAB 1: PURCHASE ORDERS */}
          {activeTab === 'orders' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>PO Number</th>
                    <th>Supplier</th>
                    <th>Order Date</th>
                    <th>Delivery Deadline</th>
                    <th>Total Amount</th>
                    <th>Fulfillment Progress</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((po) => {
                    const totalOrdered = (po.items || []).reduce((acc, i) => acc + i.quantity_ordered, 0);
                    const totalReceived = (po.items || []).reduce((acc, i) => acc + i.quantity_received, 0);
                    const pct = totalOrdered > 0 ? Math.round((totalReceived / totalOrdered) * 100) : 0;

                    return (
                      <tr key={po.id}>
                        <td style={styles.cellCode}>{po.po_number}</td>
                        <td style={styles.cellBold}>{po.supplier_name}</td>
                        <td style={styles.cellMuted}>{po.order_date}</td>
                        <td style={styles.cellMuted}>{po.expected_delivery_date || 'N/A'}</td>
                        <td style={styles.cellGreen}>${parseFloat(po.total_amount).toLocaleString()}</td>
                        <td>
                          <div style={styles.progressContainer}>
                            <div style={{ ...styles.progressBar, width: `${pct}%` }}></div>
                          </div>
                          <span style={styles.cellSub}>{totalReceived} / {totalOrdered} units ({pct}%)</span>
                        </td>
                        <td>
                          <span style={{
                            ...styles.statusBadge,
                            backgroundColor:
                              po.status === 'RECEIVED' ? '#065f46' :
                              po.status === 'PARTIALLY_RECEIVED' ? '#92400e' :
                              po.status === 'ORDERED' ? '#1e3a8a' : '#CBD5E1',
                            color:
                              po.status === 'RECEIVED' ? '#34d399' :
                              po.status === 'PARTIALLY_RECEIVED' ? '#fcd34d' :
                              po.status === 'ORDERED' ? '#60a5fa' : '#334155'
                          }}>
                            {po.status}
                          </span>
                        </td>
                        <td>
                          {po.status === 'DRAFT' && (
                            <button
                              onClick={() => handleSubmitPO(po.id)}
                              style={styles.btnActionSubmit}
                              title="Submit PO to Supplier"
                            >
                              <Send size={13} />
                              <span>Submit</span>
                            </button>
                          )}
                          {(po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED') && (
                            <button
                              onClick={() => openReceiveModal(po)}
                              style={styles.btnActionReceive}
                              title="Receive Goods (GRN)"
                            >
                              <PackageCheck size={13} />
                              <span>Receive</span>
                            </button>
                          )}
                          {po.status === 'RECEIVED' && (
                            <span style={styles.textCompleted}>100% Fulfilled</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="8" style={styles.emptyText}>No Purchase Orders yet. Create one above!</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: GOODS RECEIPTS */}
          {activeTab === 'receipts' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>GRN Number</th>
                    <th>Purchase Order</th>
                    <th>Supplier</th>
                    <th>Received Date</th>
                    <th>Received By</th>
                    <th>Items Intake</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r) => (
                    <tr key={r.id}>
                      <td style={styles.cellCode}>{r.receipt_number}</td>
                      <td style={styles.cellBold}>{r.po_number}</td>
                      <td>{r.supplier_name}</td>
                      <td style={styles.cellMuted}>{r.received_date}</td>
                      <td style={styles.cellMuted}>{r.received_by_name || 'Warehouse Staff'}</td>
                      <td>
                        {(r.items || []).map((item, idx) => (
                          <div key={idx} style={styles.cellSub}>
                            • {item.product_sku}: <strong>+{item.quantity_received} units</strong>
                          </div>
                        ))}
                      </td>
                      <td>
                        <span style={{ ...styles.statusBadge, backgroundColor: '#065f46', color: '#34d399' }}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {receipts.length === 0 && (
                    <tr>
                      <td colSpan="7" style={styles.emptyText}>No Goods Received Notes generated yet. Receive a PO to see one here!</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: New Purchase Order */}
      {showCreatePO && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3>Create Purchase Order</h3>
              <button onClick={() => setShowCreatePO(false)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreatePO} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Supplier / Vendor</label>
                  <select
                    required
                    value={newPO.supplier}
                    onChange={(e) => setNewPO({ ...newPO, supplier: e.target.value })}
                    style={styles.input}
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.company_name} ({s.supplier_code})
                      </option>
                    ))}
                  </select>
                </div>
                <div style={styles.field}>
                  <label>Expected Delivery Date</label>
                  <input
                    type="date"
                    value={newPO.expected_delivery_date}
                    onChange={(e) => setNewPO({ ...newPO, expected_delivery_date: e.target.value })}
                    style={styles.input}
                  />
                </div>
              </div>

              {/* Items Section */}
              <div style={styles.itemsSection}>
                <div style={styles.itemsHeader}>
                  <label style={{ fontWeight: '600' }}>Order Line Items</label>
                  <button type="button" onClick={addItemRow} style={styles.btnAddItem}>
                    + Add Product
                  </button>
                </div>
                {newPO.items.map((row, idx) => (
                  <div key={idx} style={styles.formRow}>
                    <div style={{ ...styles.field, flex: 2 }}>
                      <label>Product</label>
                      <select
                        value={row.product}
                        onChange={(e) => {
                          const pId = e.target.value;
                          const selectedProd = products.find((p) => p.id === parseInt(pId, 10));
                          const updated = [...newPO.items];
                          updated[idx].product = pId;
                          if (selectedProd) updated[idx].unit_cost = selectedProd.cost_price;
                          setNewPO({ ...newPO, items: updated });
                        }}
                        style={styles.input}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.sku} — {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={styles.field}>
                      <label>Quantity</label>
                      <input
                        type="number"
                        min="1"
                        value={row.quantity_ordered}
                        onChange={(e) => {
                          const updated = [...newPO.items];
                          updated[idx].quantity_ordered = e.target.value;
                          setNewPO({ ...newPO, items: updated });
                        }}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.field}>
                      <label>Unit Cost ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={row.unit_cost}
                        onChange={(e) => {
                          const updated = [...newPO.items];
                          updated[idx].unit_cost = e.target.value;
                          setNewPO({ ...newPO, items: updated });
                        }}
                        style={styles.input}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div style={styles.field}>
                <label>Notes / Terms</label>
                <textarea
                  rows="2"
                  value={newPO.notes}
                  onChange={(e) => setNewPO({ ...newPO, notes: e.target.value })}
                  placeholder="e.g. Deliver to loading dock B"
                  style={styles.textarea}
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setShowCreatePO(false)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnPrimary}>
                  Save DRAFT PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Receive Goods (GRN) */}
      {receiveTargetPO && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3>Receive Goods (GRN)</h3>
                <p style={styles.modalSub}>
                  PO: <strong>{receiveTargetPO.po_number}</strong> from {receiveTargetPO.supplier_name}
                </p>
              </div>
              <button onClick={() => setReceiveTargetPO(null)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleReceiveGoods} style={styles.form}>
              <div style={styles.receiveTableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Ordered</th>
                      <th>Received So Far</th>
                      <th>Pending</th>
                      <th>Receiving Today</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receiveForm.items.map((item, idx) => (
                      <tr key={idx}>
                        <td><strong>{item.product_sku}</strong></td>
                        <td>{item.quantity_ordered}</td>
                        <td>{item.quantity_received_so_far}</td>
                        <td style={styles.cellGreen}>{item.quantity_pending}</td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            max={item.quantity_pending}
                            value={item.quantity_received}
                            onChange={(e) => {
                              const updated = [...receiveForm.items];
                              updated[idx].quantity_received = e.target.value;
                              setReceiveForm({ ...receiveForm, items: updated });
                            }}
                            style={{ ...styles.input, width: '90px' }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={styles.field}>
                <label>Delivery Inspection Notes</label>
                <textarea
                  rows="2"
                  value={receiveForm.notes}
                  onChange={(e) => setReceiveForm({ ...receiveForm, notes: e.target.value })}
                  placeholder="e.g. Delivered via freight truck, boxes sealed, 0 damage"
                  style={styles.textarea}
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setReceiveTargetPO(null)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnConvertSubmit}>
                  Confirm Goods Receipt (@transaction.atomic)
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
  cellSub: {
    fontSize: '11px',
    color: '#475569',
  },
  cellCode: {
    fontFamily: 'monospace',
    color: '#172A54',
    fontWeight: '600',
  },
  cellGreen: {
    color: '#10b981',
    fontWeight: '600',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  progressContainer: {
    width: '100px',
    height: '6px',
    backgroundColor: '#F1F5F9',
    borderRadius: '3px',
    overflow: 'hidden',
    marginBottom: '4px',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#10b981',
  },
  btnActionSubmit: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#172A54',
    color: '#ffffff',
    border: 'none',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    cursor: 'pointer',
    fontWeight: '500',
  },
  btnActionReceive: {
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
    maxWidth: '580px',
    padding: '24px',
    color: '#0F172A',
    maxHeight: '90vh',
    overflowY: 'auto',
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
  itemsSection: {
    backgroundColor: '#0F172A',
    border: '1px solid #F1F5F9',
    borderRadius: '8px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  itemsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px',
  },
  btnAddItem: {
    background: 'none',
    border: 'none',
    color: '#172A54',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  receiveTableWrapper: {
    border: '1px solid #F1F5F9',
    borderRadius: '8px',
    overflow: 'hidden',
    marginBottom: '10px',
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
};
