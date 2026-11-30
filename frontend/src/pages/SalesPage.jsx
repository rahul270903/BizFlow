import React, { useState, useEffect, useCallback } from 'react';
import { salesAPI, inventoryAPI, crmAPI } from '../api/client';
import { TableSkeleton } from '../components/SkeletonLoader';
import {
  Truck,
  CheckCircle,
  AlertCircle,
  Plus,
  Lock,
  Send,
  X,
  Package,
  Layers
} from 'lucide-react';

export default function SalesPage() {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'shipments'
  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals
  const [showCreateSO, setShowCreateSO] = useState(false);
  const [dispatchTargetOrder, setDispatchTargetOrder] = useState(null);

  // Forms
  const [newSO, setNewSO] = useState({
    customer: '',
    notes: '',
    items: [{ product: '', quantity_ordered: 5, unit_price: 0 }]
  });

  const [dispatchForm, setDispatchForm] = useState({
    carrier: 'FedEx Priority Overnight',
    tracking_number: '',
    items: []
  });

  const fetchData = useCallback(async (signal = null, useCache = false) => {
    setLoading(true);
    try {
      const opts = { signal, useCache };
      const [sosData, shpsData, custsData, prodsData] = await Promise.all([
        salesAPI.getSalesOrders(opts),
        salesAPI.getShipments(opts),
        crmAPI.getCustomers(opts),
        inventoryAPI.getProducts(opts)
      ]);
      setOrders(sosData);
      setShipments(shpsData);
      setCustomers(custsData);
      setProducts(prodsData);
      if (custsData.length > 0 && !newSO.customer) {
        setNewSO((prev) => ({
          ...prev,
          customer: custsData[0].id,
          items: [{ product: prodsData[0]?.id || '', quantity_ordered: 5, unit_price: prodsData[0]?.unit_price || 0 }]
        }));
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to load sales data');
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
        setShowCreateSO(false);
        setDispatchTargetOrder(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleCreateSO = async (e) => {
    e.preventDefault();
    try {
      await salesAPI.createSalesOrder(newSO);
      setShowCreateSO(false);
      setSuccessMsg('DRAFT Sales Order created!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Error creating Sales Order');
    }
  };

  const handleConfirmOrder = async (orderId) => {
    const prevOrders = orders;
    // Optimistic UI update
    setOrders((list) =>
      list.map((o) => (o.id === orderId ? { ...o, status: 'CONFIRMED' } : o))
    );
    try {
      const res = await salesAPI.confirmSalesOrder(orderId);
      setSuccessMsg(res.message || 'Order confirmed and stock reserved!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setOrders(prevOrders); // Rollback cleanly on error
      setError(err.message || 'Failed to confirm order');
    }
  };

  const openDispatchModal = (order) => {
    setDispatchTargetOrder(order);
    const initialItems = (order.items || []).map((item) => ({
      sales_order_item: item.id,
      product_sku: item.product_sku,
      product_name: item.product_name,
      quantity_ordered: item.quantity_ordered,
      quantity_shipped_so_far: item.quantity_shipped,
      quantity_unshipped: item.quantity_unshipped,
      quantity_shipped: item.quantity_unshipped // default to remaining
    }));
    setDispatchForm({
      carrier: 'FedEx Priority Overnight',
      tracking_number: `FDX-${Math.floor(10000000 + Math.random() * 90000000)}`,
      items: initialItems
    });
  };

  const handleDispatch = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        carrier: dispatchForm.carrier,
        tracking_number: dispatchForm.tracking_number,
        items: dispatchForm.items.map((i) => ({
          sales_order_item: i.sales_order_item,
          quantity_shipped: parseInt(i.quantity_shipped, 10)
        }))
      };
      const res = await salesAPI.dispatchShipment(dispatchTargetOrder.id, payload);
      setDispatchTargetOrder(null);
      setSuccessMsg(res.message || 'Shipment dispatched & warehouse stock deducted!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to dispatch shipment');
    }
  };

  const addItemRow = () => {
    const firstProd = products[0];
    setNewSO((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { product: firstProd?.id || '', quantity_ordered: 5, unit_price: firstProd?.unit_price || 0 }
      ]
    }));
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Sales & Fulfillment</h2>
          <p style={styles.subtitle}>Customer Orders, Stock Reservations & Outbound Shipments</p>
        </div>
        <button onClick={() => setShowCreateSO(true)} style={styles.btnPrimary}>
          <Plus size={15} />
          <span>New Sales Order</span>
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
          <Layers size={16} />
          <span>Sales Orders ({orders.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('shipments')}
          style={{ ...styles.tab, ...(activeTab === 'shipments' ? styles.tabActive : {}) }}
        >
          <Truck size={16} />
          <span>Outbound Shipments ({shipments.length})</span>
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} cols={7} />
      ) : (
        <div style={styles.content}>
          {activeTab === 'orders' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>SO Number</th>
                    <th>Customer</th>
                    <th>Order Date</th>
                    <th>Total Amount</th>
                    <th>Fulfillment Progress</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((so) => {
                    const totalOrdered = (so.items || []).reduce((acc, i) => acc + i.quantity_ordered, 0);
                    const totalShipped = (so.items || []).reduce((acc, i) => acc + i.quantity_shipped, 0);
                    const pct = totalOrdered > 0 ? Math.round((totalShipped / totalOrdered) * 100) : 0;

                    return (
                      <tr key={so.id}>
                        <td style={styles.cellCode}>{so.so_number}</td>
                        <td style={styles.cellBold}>{so.customer_name}</td>
                        <td style={styles.cellMuted}>{so.order_date}</td>
                        <td style={styles.cellGreen}>${parseFloat(so.total_amount).toLocaleString()}</td>
                        <td>
                          <div style={styles.progressContainer}>
                            <div style={{ ...styles.progressBar, width: `${pct}%` }}></div>
                          </div>
                          <span style={styles.cellSub}>{totalShipped} / {totalOrdered} shipped ({pct}%)</span>
                        </td>
                        <td>
                          <span style={{
                            ...styles.statusBadge,
                            backgroundColor:
                              so.status === 'SHIPPED' ? '#065f46' :
                              so.status === 'CONFIRMED' ? '#1e3a8a' :
                              so.status === 'PARTIALLY_SHIPPED' ? '#92400e' : '#CBD5E1',
                            color:
                              so.status === 'SHIPPED' ? '#34d399' :
                              so.status === 'CONFIRMED' ? '#60a5fa' :
                              so.status === 'PARTIALLY_SHIPPED' ? '#fcd34d' : '#334155'
                          }}>
                            {so.status}
                          </span>
                        </td>
                        <td>
                          {so.status === 'DRAFT' && (
                            <button
                              onClick={() => handleConfirmOrder(so.id)}
                              style={styles.btnActionConfirm}
                              title="Confirm Order & Reserve Stock"
                            >
                              <Lock size={12} />
                              <span>Confirm (Reserve)</span>
                            </button>
                          )}
                          {(so.status === 'CONFIRMED' || so.status === 'PARTIALLY_SHIPPED') && (
                            <button
                              onClick={() => openDispatchModal(so)}
                              style={styles.btnActionDispatch}
                              title="Dispatch Shipment"
                            >
                              <Truck size={12} />
                              <span>Dispatch</span>
                            </button>
                          )}
                          {so.status === 'SHIPPED' && (
                            <span style={styles.textCompleted}>Dispatched</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="7" style={styles.emptyText}>No Sales Orders found. Create one above!</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'shipments' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Shipment Number</th>
                    <th>Sales Order</th>
                    <th>Customer</th>
                    <th>Carrier / Tracking</th>
                    <th>Dispatched At</th>
                    <th>Items Packed</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shipments.map((shp) => (
                    <tr key={shp.id}>
                      <td style={styles.cellCode}>{shp.shipment_number}</td>
                      <td style={styles.cellBold}>{shp.so_number}</td>
                      <td>{shp.customer_name}</td>
                      <td>
                        <strong>{shp.carrier}</strong>
                        <div style={styles.cellSub}>{shp.tracking_number}</div>
                      </td>
                      <td style={styles.cellMuted}>{new Date(shp.shipped_at || shp.created_at).toLocaleString()}</td>
                      <td>
                        {(shp.items || []).map((item, idx) => (
                          <div key={idx} style={styles.cellSub}>
                            • {item.product_sku}: <strong>{item.quantity_shipped} units</strong>
                          </div>
                        ))}
                      </td>
                      <td>
                        <span style={{ ...styles.statusBadge, backgroundColor: '#065f46', color: '#34d399' }}>
                          {shp.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {shipments.length === 0 && (
                    <tr>
                      <td colSpan="7" style={styles.emptyText}>No shipments dispatched yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: New Sales Order */}
      {showCreateSO && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3>Create Sales Order</h3>
              <button onClick={() => setShowCreateSO(false)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateSO} style={styles.form}>
              <div style={styles.field}>
                <label>Customer Account</label>
                <select
                  required
                  value={newSO.customer}
                  onChange={(e) => setNewSO({ ...newSO, customer: e.target.value })}
                  style={styles.input}
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company_name} ({c.customer_code})
                    </option>
                  ))}
                </select>
              </div>

              {/* Items */}
              <div style={styles.itemsSection}>
                <div style={styles.itemsHeader}>
                  <label style={{ fontWeight: '600' }}>Order Line Items</label>
                  <button type="button" onClick={addItemRow} style={styles.btnAddItem}>
                    + Add Product
                  </button>
                </div>
                {newSO.items.map((row, idx) => (
                  <div key={idx} style={styles.formRow}>
                    <div style={{ ...styles.field, flex: 2 }}>
                      <label>Product</label>
                      <select
                        value={row.product}
                        onChange={(e) => {
                          const pId = e.target.value;
                          const selectedProd = products.find((p) => p.id === parseInt(pId, 10));
                          const updated = [...newSO.items];
                          updated[idx].product = pId;
                          if (selectedProd) updated[idx].unit_price = selectedProd.unit_price;
                          setNewSO({ ...newSO, items: updated });
                        }}
                        style={styles.input}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.sku} — {p.name} (Avail: {p.inventory?.quantity_available ?? 0})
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
                          const updated = [...newSO.items];
                          updated[idx].quantity_ordered = e.target.value;
                          setNewSO({ ...newSO, items: updated });
                        }}
                        style={styles.input}
                      />
                    </div>
                    <div style={styles.field}>
                      <label>Unit Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={row.unit_price}
                        onChange={(e) => {
                          const updated = [...newSO.items];
                          updated[idx].unit_price = e.target.value;
                          setNewSO({ ...newSO, items: updated });
                        }}
                        style={styles.input}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div style={styles.field}>
                <label>Notes / Delivery Instructions</label>
                <textarea
                  rows="2"
                  value={newSO.notes}
                  onChange={(e) => setNewSO({ ...newSO, notes: e.target.value })}
                  style={styles.textarea}
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setShowCreateSO(false)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnPrimary}>
                  Save DRAFT Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Dispatch Shipment */}
      {dispatchTargetOrder && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3>Dispatch Outbound Shipment</h3>
                <p style={styles.modalSub}>
                  SO: <strong>{dispatchTargetOrder.so_number}</strong> for {dispatchTargetOrder.customer_name}
                </p>
              </div>
              <button onClick={() => setDispatchTargetOrder(null)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleDispatch} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Carrier</label>
                  <input
                    type="text"
                    required
                    value={dispatchForm.carrier}
                    onChange={(e) => setDispatchForm({ ...dispatchForm, carrier: e.target.value })}
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label>Tracking Number</label>
                  <input
                    type="text"
                    required
                    value={dispatchForm.tracking_number}
                    onChange={(e) => setDispatchForm({ ...dispatchForm, tracking_number: e.target.value })}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.receiveTableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Ordered</th>
                      <th>Shipped So Far</th>
                      <th>Pending</th>
                      <th>Ship Today</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dispatchForm.items.map((item, idx) => (
                      <tr key={idx}>
                        <td><strong>{item.product_sku}</strong></td>
                        <td>{item.quantity_ordered}</td>
                        <td>{item.quantity_shipped_so_far}</td>
                        <td style={styles.cellGreen}>{item.quantity_unshipped}</td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            max={item.quantity_unshipped}
                            value={item.quantity_shipped}
                            onChange={(e) => {
                              const updated = [...dispatchForm.items];
                              updated[idx].quantity_shipped = e.target.value;
                              setDispatchForm({ ...dispatchForm, items: updated });
                            }}
                            style={{ ...styles.input, width: '90px' }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setDispatchTargetOrder(null)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnConvertSubmit}>
                  Confirm Dispatch (@transaction.atomic)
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
  btnActionConfirm: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#1E3A6D',
    color: '#ffffff',
    border: 'none',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    cursor: 'pointer',
    fontWeight: '500',
  },
  btnActionDispatch: {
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
