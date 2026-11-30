import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { crmAPI } from '../api/client';
import { TableSkeleton } from '../components/SkeletonLoader';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { 
  Users, 
  Building2, 
  TrendingUp, 
  Plus, 
  ArrowRight, 
  CheckCircle, 
  AlertCircle,
  Search,
  X
} from 'lucide-react';

export default function CRMPage() {
  const [activeTab, setActiveTab] = useState('leads'); // 'leads', 'customers', 'opportunities'
  const [leads, setLeads] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebouncedValue(searchQuery, 250);

  // Modals state
  const [showCreateLead, setShowCreateLead] = useState(false);
  const [selectedLeadForConvert, setSelectedLeadForConvert] = useState(null);

  // Form states
  const [newLead, setNewLead] = useState({
    full_name: '',
    company_name: '',
    email: '',
    phone: '',
    source: 'WEBSITE',
    estimated_value: '5000.00'
  });

  const [convertForm, setConvertForm] = useState({
    billing_address: '',
    shipping_address: '',
    credit_limit: '10000.00',
    create_opportunity: true,
    opportunity_title: '',
    expected_amount: '5000.00'
  });

  const fetchData = useCallback(async (signal = null, useCache = false) => {
    setLoading(true);
    try {
      const opts = { signal, useCache };
      const [leadsData, customersData, oppsData] = await Promise.all([
        crmAPI.getLeads(opts),
        crmAPI.getCustomers(opts),
        crmAPI.getOpportunities(opts)
      ]);
      setLeads(leadsData);
      setCustomers(customersData);
      setOpportunities(oppsData);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to load CRM data');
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
        setShowCreateLead(false);
        setSelectedLeadForConvert(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filteredLeads = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((l) =>
      l.full_name.toLowerCase().includes(q) ||
      l.company_name.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q)
    );
  }, [leads, debouncedQuery]);

  const filteredCustomers = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      c.company_name.toLowerCase().includes(q) ||
      c.customer_code.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  }, [customers, debouncedQuery]);

  const filteredOpportunities = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return opportunities;
    return opportunities.filter((o) =>
      o.title.toLowerCase().includes(q) ||
      (o.customer_name || '').toLowerCase().includes(q)
    );
  }, [opportunities, debouncedQuery]);

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      await crmAPI.createLead(newLead);
      setShowCreateLead(false);
      setNewLead({
        full_name: '',
        company_name: '',
        email: '',
        phone: '',
        source: 'WEBSITE',
        estimated_value: '5000.00'
      });
      setSuccessMsg('Lead successfully created!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Error creating lead');
    }
  };

  const openConvertModal = (lead) => {
    setSelectedLeadForConvert(lead);
    setConvertForm({
      billing_address: '100 Business Parkway, Suite 100',
      shipping_address: '100 Business Parkway, Dock 1',
      credit_limit: '20000.00',
      create_opportunity: true,
      opportunity_title: `Q4 Deal - ${lead.company_name}`,
      expected_amount: lead.estimated_value
    });
  };

  const handleConvertLead = async (e) => {
    e.preventDefault();
    try {
      const res = await crmAPI.convertLead(selectedLeadForConvert.id, convertForm);
      setSelectedLeadForConvert(null);
      setSuccessMsg(res.message || 'Lead converted successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to convert lead');
    }
  };

  return (
    <div style={styles.container}>
      {/* Top Header */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>CRM Module</h2>
          <p style={styles.subtitle}>Manage Leads, Accounts & Deal Pipeline</p>
        </div>
        <button onClick={() => setShowCreateLead(true)} style={styles.btnPrimary}>
          <Plus size={16} />
          <span>New Lead</span>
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

      {/* Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #D5E0EE', marginBottom: '20px', gap: '12px', flexWrap: 'wrap' }}>
        <div style={{ ...styles.tabs, borderBottom: 'none', marginBottom: 0 }}>
          <button
            onClick={() => setActiveTab('leads')}
            style={{ ...styles.tab, ...(activeTab === 'leads' ? styles.tabActive : {}) }}
          >
            <Users size={16} />
            <span>Leads ({filteredLeads.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('customers')}
            style={{ ...styles.tab, ...(activeTab === 'customers' ? styles.tabActive : {}) }}
          >
            <Building2 size={16} />
            <span>Customers & Accounts ({filteredCustomers.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('opportunities')}
            style={{ ...styles.tab, ...(activeTab === 'opportunities' ? styles.tabActive : {}) }}
          >
            <TrendingUp size={16} />
            <span>Opportunities ({filteredOpportunities.length})</span>
          </button>
        </div>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
          <Search size={14} color="#64748B" style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter leads, accounts, deals..."
            style={{ ...styles.input, paddingLeft: '32px', width: '240px', backgroundColor: '#FFFFFF' }}
          />
        </div>
      </div>

      {/* Tab Content */}
      {loading ? (
        <TableSkeleton rows={5} cols={7} />
      ) : (
        <div style={styles.content}>
          {activeTab === 'leads' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Lead Name</th>
                    <th>Company</th>
                    <th>Email / Phone</th>
                    <th>Source</th>
                    <th>Est. Value</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map((lead) => (
                    <tr key={lead.id}>
                      <td style={styles.cellBold}>{lead.full_name}</td>
                      <td>{lead.company_name}</td>
                      <td style={styles.cellMuted}>{lead.email}<br />{lead.phone}</td>
                      <td><span style={styles.tag}>{lead.source}</span></td>
                      <td style={styles.cellGreen}>${parseFloat(lead.estimated_value).toLocaleString()}</td>
                      <td>
                        <span style={{
                          ...styles.statusBadge,
                          backgroundColor: lead.status === 'CONVERTED' ? '#065f46' : '#1e3a8a',
                          color: lead.status === 'CONVERTED' ? '#34d399' : '#60a5fa'
                        }}>
                          {lead.status}
                        </span>
                      </td>
                      <td>
                        {lead.status !== 'CONVERTED' ? (
                          <button
                            onClick={() => openConvertModal(lead)}
                            style={styles.btnConvert}
                          >
                            <span>Convert</span>
                            <ArrowRight size={14} />
                          </button>
                        ) : (
                          <span style={styles.textMuted}>Converted</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {leads.length === 0 && (
                    <tr>
                      <td colSpan="7" style={styles.emptyText}>No leads found. Click "New Lead" to add one!</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'customers' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Company Name</th>
                    <th>Primary Email</th>
                    <th>Contacts</th>
                    <th>Credit Limit</th>
                    <th>Origin</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((c) => (
                    <tr key={c.id}>
                      <td style={styles.cellCode}>{c.customer_code}</td>
                      <td style={styles.cellBold}>{c.company_name}</td>
                      <td style={styles.cellMuted}>{c.email}</td>
                      <td>
                        {c.contacts && c.contacts.length > 0 ? (
                          <div>
                            <strong>{c.contacts[0].full_name}</strong>
                            <div style={styles.cellSub}>{c.contacts[0].job_title}</div>
                          </div>
                        ) : 'None'}
                      </td>
                      <td style={styles.cellGreen}>${parseFloat(c.credit_limit).toLocaleString()}</td>
                      <td>
                        {c.converted_from_lead ? (
                          <span style={styles.tag}>From Lead #{c.converted_from_lead}</span>
                        ) : (
                          <span style={styles.tag}>Direct</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td colSpan="6" style={styles.emptyText}>No customer accounts yet. Convert a lead to see one appear here!</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'opportunities' && (
            <div style={styles.tableCard}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Deal Title</th>
                    <th>Customer</th>
                    <th>Stage</th>
                    <th>Expected Amount</th>
                    <th>Close Date</th>
                    <th>Probability</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOpportunities.map((opp) => (
                    <tr key={opp.id}>
                      <td style={styles.cellBold}>{opp.title}</td>
                      <td>{opp.customer_name}</td>
                      <td><span style={styles.tag}>{opp.stage}</span></td>
                      <td style={styles.cellGreen}>${parseFloat(opp.expected_amount).toLocaleString()}</td>
                      <td>{opp.expected_close_date}</td>
                      <td>{opp.probability}%</td>
                    </tr>
                  ))}
                  {opportunities.length === 0 && (
                    <tr>
                      <td colSpan="6" style={styles.emptyText}>No active deals yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Lead */}
      {showCreateLead && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3>Create New Lead</h3>
              <button onClick={() => setShowCreateLead(false)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateLead} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Full Name</label>
                  <input
                    type="text"
                    required
                    value={newLead.full_name}
                    onChange={(e) => setNewLead({ ...newLead, full_name: e.target.value })}
                    placeholder="e.g. John Doe"
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label>Company Name</label>
                  <input
                    type="text"
                    required
                    value={newLead.company_name}
                    onChange={(e) => setNewLead({ ...newLead, company_name: e.target.value })}
                    placeholder="e.g. Acme Industries"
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
                    value={newLead.email}
                    onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                    placeholder="john@acme.com"
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label>Phone</label>
                  <input
                    type="text"
                    value={newLead.phone}
                    onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                    placeholder="+1-555-0199"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label>Source</label>
                  <select
                    value={newLead.source}
                    onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                    style={styles.input}
                  >
                    <option value="WEBSITE">Website</option>
                    <option value="REFERRAL">Referral</option>
                    <option value="COLD_CALL">Cold Call</option>
                    <option value="TRADE_SHOW">Trade Show</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label>Estimated Deal Value ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newLead.estimated_value}
                    onChange={(e) => setNewLead({ ...newLead, estimated_value: e.target.value })}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setShowCreateLead(false)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnPrimary}>
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Convert Lead */}
      {selectedLeadForConvert && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3>Convert Lead to Customer</h3>
                <p style={styles.modalSub}>
                  Converting: <strong>{selectedLeadForConvert.full_name}</strong> ({selectedLeadForConvert.company_name})
                </p>
              </div>
              <button onClick={() => setSelectedLeadForConvert(null)} style={styles.iconBtn}><X size={18} /></button>
            </div>
            <form onSubmit={handleConvertLead} style={styles.form}>
              <div style={styles.field}>
                <label>Billing Address</label>
                <textarea
                  rows="2"
                  value={convertForm.billing_address}
                  onChange={(e) => setConvertForm({ ...convertForm, billing_address: e.target.value })}
                  style={styles.textarea}
                />
              </div>

              <div style={styles.field}>
                <label>Shipping Address</label>
                <textarea
                  rows="2"
                  value={convertForm.shipping_address}
                  onChange={(e) => setConvertForm({ ...convertForm, shipping_address: e.target.value })}
                  style={styles.textarea}
                />
              </div>

              <div style={styles.field}>
                <label>Approved Credit Limit ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={convertForm.credit_limit}
                  onChange={(e) => setConvertForm({ ...convertForm, credit_limit: e.target.value })}
                  style={styles.input}
                />
              </div>

              <div style={styles.checkboxGroup}>
                <input
                  type="checkbox"
                  id="createOpp"
                  checked={convertForm.create_opportunity}
                  onChange={(e) => setConvertForm({ ...convertForm, create_opportunity: e.target.checked })}
                />
                <label htmlFor="createOpp">Create Initial Sales Opportunity</label>
              </div>

              {convertForm.create_opportunity && (
                <div style={styles.formRow}>
                  <div style={styles.field}>
                    <label>Opportunity Title</label>
                    <input
                      type="text"
                      value={convertForm.opportunity_title}
                      onChange={(e) => setConvertForm({ ...convertForm, opportunity_title: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.field}>
                    <label>Deal Amount ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={convertForm.expected_amount}
                      onChange={(e) => setConvertForm({ ...convertForm, expected_amount: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                </div>
              )}

              <div style={styles.modalActions}>
                <button type="button" onClick={() => setSelectedLeadForConvert(null)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnConvertSubmit}>
                  Confirm & Convert (@transaction.atomic)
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
    color: '#64748b',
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
  tag: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    fontSize: '11px',
    fontWeight: '500',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  btnConvert: {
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
  checkboxGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    color: '#172A54',
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    marginTop: '10px',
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
