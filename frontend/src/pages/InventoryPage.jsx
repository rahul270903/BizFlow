import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { inventoryAPI } from '../api/client';
import { TableSkeleton } from '../components/SkeletonLoader';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  Package,
  Truck,
  History,
  Plus,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle,
  AlertCircle,
  Search,
  X,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState('products'); // 'products', 'suppliers', 'ledger'
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebouncedValue(searchQuery, 250);

  // Modals
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [showCreateSupplier, setShowCreateSupplier] = useState(false);
  const [adjustTargetProduct, setAdjustTargetProduct] = useState(null);

  // Forms
  const [newProduct, setNewProduct] = useState({
    sku: '',
    name: '',
    category: 'Electronics',
    unit_of_measure: 'PCS',
    unit_price: '99.00',
    cost_price: '60.00',
    description: ''
  });

  const [newSupplier, setNewSupplier] = useState({
    company_name: '',
    contact_name: '',
    email: '',
    phone: '',
    payment_terms_days: 30
  });

  const [adjustForm, setAdjustForm] = useState({
    quantity_delta: 10,
    notes: 'Physical count adjustment'
  });

  const fetchData = useCallback(async (signal = null, useCache = false) => {
    setLoading(true);
    try {
      const opts = { signal, useCache };
      const [prodsData, supsData, ledgerData] = await Promise.all([
        inventoryAPI.getProducts(opts),
        inventoryAPI.getSuppliers(opts),
        inventoryAPI.getStockMovements(opts)
      ]);
      setProducts(prodsData);
      setSuppliers(supsData);
      setMovements(ledgerData);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to load inventory data');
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
        setShowCreateProduct(false);
        setShowCreateSupplier(false);
        setAdjustTargetProduct(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filteredProducts = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      p.sku.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }, [products, debouncedQuery]);

  const filteredSuppliers = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) =>
      s.company_name.toLowerCase().includes(q) ||
      s.supplier_code.toLowerCase().includes(q)
    );
  }, [suppliers, debouncedQuery]);

  const filteredMovements = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return movements;
    return movements.filter((m) =>
      (m.product_sku || '').toLowerCase().includes(q) ||
      (m.movement_type || '').toLowerCase().includes(q) ||
      (m.notes || '').toLowerCase().includes(q)
    );
  }, [movements, debouncedQuery]);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await inventoryAPI.createProduct(newProduct);
      setShowCreateProduct(false);
      setNewProduct({
        sku: '',
        name: '',
        category: 'Electronics',
        unit_of_measure: 'PCS',
        unit_price: '99.00',
        cost_price: '60.00',
        description: ''
      });
      setSuccessMsg('Product SKU created! Initial inventory auto-initialized to 0.');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Error creating product');
    }
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    try {
      await inventoryAPI.createSupplier(newSupplier);
      setShowCreateSupplier(false);
      setNewSupplier({
        company_name: '',
        contact_name: '',
        email: '',
        phone: '',
        payment_terms_days: 30
      });
      setSuccessMsg('Supplier registered successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Error creating supplier');
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    try {
      const delta = parseInt(adjustForm.quantity_delta, 10);
      const res = await inventoryAPI.adjustStock(
        adjustTargetProduct.id,
        delta,
        adjustForm.notes
      );
      setAdjustTargetProduct(null);
      setSuccessMsg(res.message || 'Stock updated and ledger entry logged!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to adjust stock');
    }
  };

  return (
    <div style={styles.container}>
      {/* Top Header */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Inventory & Catalog</h2>
          <p style={styles.subtitle}>
            Product Master, Operational Stock Counters, Suppliers & Immutable Ledger
          </p>
        </div>
        <div style={styles.actionBtns}>
          <button onClick={() => setShowCreateSupplier(true)} style={styles.btnSecondary}>
            <Truck size={15} />
            <span>New Supplier</span>
          </button>
          <button onClick={() => setShowCreateProduct(true)} style={styles.btnPrimary}>
            <Plus size={15} />
            <span>New Product SKU</span>
          </button>
        </div>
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

      {/* Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #D5E0EE', marginBottom: '20px', gap: '12px', flexWrap: 'wrap' }}>
        <div style={{ ...styles.tabs, borderBottom: 'none', marginBottom: 0 }}>
          <button
            onClick={() => setActiveTab('products')}
            style={{ ...styles.tab, ...(activeTab === 'products' ? styles.tabActive : {}) }}
          >
            <Package size={16} />
            <span>Product Catalog & Stock ({filteredProducts.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('suppliers')}
            style={{ ...styles.tab, ...(activeTab === 'suppliers' ? styles.tabActive : {}) }}
          >
            <Truck size={16} />
            <span>Suppliers & Vendors ({filteredSuppliers.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            style={{ ...styles.tab, ...(activeTab === 'ledger' ? styles.tabActive : {}) }}
          >
            <History size={16} />
            <span>Stock Movement Ledger ({filteredMovements.length})</span>
          </button>
        </div>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
          <Search size={14} color="#64748B" style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SKU, product, supplier..."
            style={{ ...styles.input, paddingLeft: '32px', width: '240px', backgroundColor: '#FFFFFF' }}
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={8} />
      ) : (
        <div style={styles.content}>
          {/* TAB 1: PRODUCTS & STOCK */}
          {activeTab === 'products' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Selling Price</th>
                    <th>Cost Price</th>
                    <th>On Hand</th>
                    <th>Reserved</th>
                    <th>Available</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const inv = p.inventory || {};
                    const isLow = inv.is_low_stock;
                    return (
                      <tr key={p.id}>
                        <td style={styles.cellCode}>{p.sku}</td>
                        <td style={styles.cellBold}>
                          {p.name}
                          {isLow && (
                            <span style={styles.lowStockBadge}>
                              <AlertTriangle size={10} style={{ marginRight: 3 }} />
                              Low Stock
                            </span>
                          )}
                        </td>
                        <td><span style={styles.tag}>{p.category}</span></td>
                        <td>${parseFloat(p.unit_price).toFixed(2)}</td>
                        <td style={styles.cellMuted}>${parseFloat(p.cost_price).toFixed(2)}</td>
                        <td style={styles.cellBold}>{inv.quantity_on_hand ?? 0} {p.unit_of_measure}</td>
                        <td style={styles.cellMuted}>{inv.quantity_reserved ?? 0}</td>
                        <td style={{ ...styles.cellGreen, fontWeight: '700' }}>
                          {inv.quantity_available ?? 0}
                        </td>
                        <td>
                          <button
                            onClick={() => {
                              setAdjustTargetProduct(p);
                              setAdjustForm({ quantity_delta: 10, notes: 'Count adjustment' });
                            }}
                            style={styles.btnAdjust}
                            title="Adjust physical stock"
                          >
                            <SlidersHorizontal size={13} />
                            <span>Adjust</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {products.length === 0 && (
                    <tr>
                      <td colSpan="9" style={styles.emptyText}>No products found. Add your first SKU above!</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: SUPPLIERS */}
          {activeTab === 'suppliers' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Company Name</th>
                    <th>Contact Person</th>
                    <th>Email / Phone</th>
                    <th>Payment Terms</th>
                    <th>Products Sourced</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSuppliers.map((s) => (
                    <tr key={s.id}>
                      <td style={styles.cellCode}>{s.supplier_code}</td>
                      <td style={styles.cellBold}>{s.company_name}</td>
                      <td>{s.contact_name || 'N/A'}</td>
                      <td style={styles.cellMuted}>{s.email}<br />{s.phone}</td>
                      <td>Net {s.payment_terms_days} Days</td>
                      <td>
                        <span style={styles.tag}>{s.supplied_products_count || 0} Products</span>
                      </td>
                    </tr>
                  ))}
                  {suppliers.length === 0 && (
                    <tr>
                      <td colSpan="6" style={styles.emptyText}>No suppliers registered yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: IMMUTABLE AUDIT LEDGER */}
          {activeTab === 'ledger' && (
            <div style={styles.tableCard}>
              <div style={styles.ledgerHeader}>
                <span style={styles.ledgerNotice}>
                  Immutable Audit Ledger: Every physical or reservation stock change is permanently stamped below.
                </span>
              </div>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Product</th>
                    <th>Movement Type</th>
                    <th>Change Delta</th>
                    <th>Reference</th>
                    <th>Logged By</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMovements.map((m) => {
                    const isPositive = m.quantity_delta > 0;
                    return (
                      <tr key={m.id}>
                        <td style={styles.cellMuted}>{new Date(m.created_at).toLocaleString()}</td>
                        <td style={styles.cellBold}>
                          {m.product_sku}
                          <div style={styles.cellSub}>{m.product_name}</div>
                        </td>
                        <td><span style={styles.tag}>{m.movement_type}</span></td>
                        <td>
                          <span style={{
                            ...styles.deltaBadge,
                            color: isPositive ? '#34d399' : '#f87171',
                            backgroundColor: isPositive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)'
                          }}>
                            {isPositive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                            {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                          </span>
                        </td>
                        <td style={styles.cellMuted}>{m.reference_type}</td>
                        <td style={styles.cellMuted}>{m.created_by_name || 'System / Warehouse'}</td>
                        <td style={styles.cellMuted}>{m.notes || '-'}</td>
                      </tr>
                    );
                  })}
                  {movements.length === 0 && (
                    <tr>
                      <td colSpan="7" style={styles.emptyText}>No stock movements logged yet. Adjust stock to see a movement row created.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: New Product */}
      {showCreateProduct && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3>Create Product SKU</h3>
              <button onClick={() => setShowCreateProduct(false)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateProduct} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>SKU (Stock Keeping Unit)</label>
                  <input
                    type="text"
                    required
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value.toUpperCase() })}
                    placeholder="e.g. SKU-SSD-1TB"
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label>Product Name</label>
                  <input
                    type="text"
                    required
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    placeholder="e.g. 1TB NVMe M.2 SSD"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Category</label>
                  <input
                    type="text"
                    required
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    placeholder="e.g. Storage, Electronics"
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label>Unit of Measure</label>
                  <input
                    type="text"
                    value={newProduct.unit_of_measure}
                    onChange={(e) => setNewProduct({ ...newProduct, unit_of_measure: e.target.value })}
                    placeholder="PCS, BOX, KG"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Standard Selling Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProduct.unit_price}
                    onChange={(e) => setNewProduct({ ...newProduct, unit_price: e.target.value })}
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label>Standard Cost Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProduct.cost_price}
                    onChange={(e) => setNewProduct({ ...newProduct, cost_price: e.target.value })}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setShowCreateProduct(false)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnPrimary}>
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Supplier */}
      {showCreateSupplier && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3>Register Vendor / Supplier</h3>
              <button onClick={() => setShowCreateSupplier(false)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateSupplier} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Company / Supplier Name</label>
                  <input
                    type="text"
                    required
                    value={newSupplier.company_name}
                    onChange={(e) => setNewSupplier({ ...newSupplier, company_name: e.target.value })}
                    placeholder="e.g. Western Digital Corp"
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label>Contact Name</label>
                  <input
                    type="text"
                    value={newSupplier.contact_name}
                    onChange={(e) => setNewSupplier({ ...newSupplier, contact_name: e.target.value })}
                    placeholder="e.g. Sales Rep Name"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Email</label>
                  <input
                    type="email"
                    required
                    value={newSupplier.email}
                    onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })}
                    placeholder="sales@supplier.com"
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label>Phone</label>
                  <input
                    type="text"
                    value={newSupplier.phone}
                    onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                    placeholder="+1-800-555-0199"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label>Payment Terms (Days)</label>
                <input
                  type="number"
                  value={newSupplier.payment_terms_days}
                  onChange={(e) => setNewSupplier({ ...newSupplier, payment_terms_days: e.target.value })}
                  placeholder="30"
                  style={styles.input}
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setShowCreateSupplier(false)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnPrimary}>
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Adjust Stock */}
      {adjustTargetProduct && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3>Adjust Physical Stock</h3>
                <p style={styles.modalSub}>
                  SKU: <strong>{adjustTargetProduct.sku}</strong> ({adjustTargetProduct.name})
                </p>
              </div>
              <button onClick={() => setAdjustTargetProduct(null)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleAdjustStock} style={styles.form}>
              <div style={styles.field}>
                <label>Current Physical Stock</label>
                <div style={styles.staticField}>
                  {adjustTargetProduct.inventory?.quantity_on_hand ?? 0} units
                </div>
              </div>

              <div style={styles.field}>
                <label>Quantity Delta (+ to increase, - to decrease)</label>
                <input
                  type="number"
                  required
                  value={adjustForm.quantity_delta}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity_delta: e.target.value })}
                  placeholder="e.g. +20 or -5"
                  style={styles.input}
                />
              </div>

              <div style={styles.field}>
                <label>Reason / Audit Note</label>
                <textarea
                  rows="2"
                  required
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                  placeholder="e.g. Physical inventory cycle count variance"
                  style={styles.textarea}
                />
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setAdjustTargetProduct(null)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnConvertSubmit}>
                  Apply Adjustment (@transaction.atomic)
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
  actionBtns: {
    display: 'flex',
    gap: '10px',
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
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    color: '#334155',
    padding: '8px 14px',
    borderRadius: '8px',
    fontSize: '13px',
    cursor: 'pointer',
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
  ledgerHeader: {
    padding: '12px 18px',
    borderBottom: '1px solid #F1F5F9',
    backgroundColor: '#0F172A',
  },
  ledgerNotice: {
    fontSize: '12px',
    color: '#475569',
    fontWeight: '500',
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
    color: '#64748b',
  },
  cellCode: {
    fontFamily: 'monospace',
    color: '#172A54',
    fontWeight: '600',
  },
  cellGreen: {
    color: '#10b981',
  },
  lowStockBadge: {
    marginLeft: '8px',
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    color: '#f59e0b',
    fontSize: '10px',
    padding: '2px 6px',
    borderRadius: '4px',
    border: '1px solid rgba(245, 158, 11, 0.3)',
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
  deltaBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    padding: '2px 8px',
    borderRadius: '4px',
    fontWeight: '700',
    fontSize: '12px',
  },
  btnAdjust: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    color: '#172A54',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    cursor: 'pointer',
    fontWeight: '500',
  },
  textMuted: {
    color: '#64748b',
    fontSize: '12px',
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
    color: '#34d399',
    fontWeight: '600',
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
};
