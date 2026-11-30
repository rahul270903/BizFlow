import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { settingsAPI } from '../api/client';
import { TableSkeleton } from '../components/SkeletonLoader';
import {
  User,
  Lock,
  Shield,
  Users,
  Plus,
  CheckCircle,
  AlertCircle,
  X,
  KeyRound,
  UserCheck,
  UserX,
} from 'lucide-react';

const ROLES = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'SALES_REP', label: 'Sales Rep' },
  { value: 'PURCHASING_OFFICER', label: 'Purchasing Officer' },
  { value: 'WAREHOUSE_MANAGER', label: 'Warehouse Manager' },
  { value: 'FINANCE', label: 'Finance' },
];

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState(isAdmin ? 'users' : 'profile');
  const [usersList, setUsersList] = useState([]);
  const [matrix, setMatrix] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Profile form
  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.employee_profile?.phone || '',
  });

  // Password form
  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
  });

  // Create user modal (Admin)
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    role: 'SALES_REP',
    department: 'Sales',
    job_title: '',
    phone: '',
    password: 'Password123!',
  });

  const showToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const fetchSettingsData = useCallback(async () => {
    setLoading(true);
    try {
      const promises = [settingsAPI.getPermissionsMatrix({ useCache: true })];
      if (isAdmin) {
        promises.push(settingsAPI.getUsers({ useCache: true }));
      }
      const [matrixData, usersData] = await Promise.all(promises);
      setMatrix(matrixData);
      if (usersData) setUsersList(usersData);
    } catch (err) {
      setError(err.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchSettingsData();
  }, [fetchSettingsData]);

  // Esc key closes modal
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setShowCreateUser(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await settingsAPI.updateMe(profileForm);
      if (refreshUser) await refreshUser();
      showToast('Profile details updated.');
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await settingsAPI.changePassword(pwForm);
      setPwForm({ current_password: '', new_password: '' });
      showToast(res.message || 'Password updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update password');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const created = await settingsAPI.createUser(newUser);
      setUsersList((prev) => [...prev, created]);
      setShowCreateUser(false);
      setNewUser({
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        role: 'SALES_REP',
        department: 'Sales',
        job_title: '',
        phone: '',
        password: 'Password123!',
      });
      showToast(`User '${created.username}' created with ${created.role} access.`);
    } catch (err) {
      setError(err.message || 'Failed to create user');
    }
  };

  // Optimistic Role Change
  const handleRoleChange = async (targetUser, nextRole) => {
    const prevUsers = usersList;
    setUsersList((list) =>
      list.map((u) => (u.id === targetUser.id ? { ...u, role: nextRole } : u))
    );
    try {
      await settingsAPI.updateUser(targetUser.id, { role: nextRole });
      showToast(`Updated ${targetUser.username}'s role to ${nextRole}.`);
    } catch (err) {
      setUsersList(prevUsers); // Rollback
      setError(err.message || 'Failed to update role');
    }
  };

  // Optimistic Active/Inactive Toggle
  const handleToggleActive = async (targetUser) => {
    const nextActive = !targetUser.is_active;
    const prevUsers = usersList;
    setUsersList((list) =>
      list.map((u) => (u.id === targetUser.id ? { ...u, is_active: nextActive } : u))
    );
    try {
      await settingsAPI.updateUser(targetUser.id, { is_active: nextActive });
      showToast(
        `${targetUser.username} is now ${nextActive ? 'Active' : 'Suspended'}.`
      );
    } catch (err) {
      setUsersList(prevUsers); // Rollback
      setError(err.message || 'Failed to update user status');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Settings & Access Control</h2>
          <p style={styles.subtitle}>
            {isAdmin
              ? 'Monitor user accounts, assign RBAC roles, and inspect module permissions.'
              : 'Manage your personal profile, security credentials, and view your role permissions.'}
          </p>
        </div>
        {isAdmin && activeTab === 'users' && (
          <button type="button" onClick={() => setShowCreateUser(true)} style={styles.btnPrimary}>
            <Plus size={15} />
            <span>Provision User</span>
          </button>
        )}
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
          <button type="button" onClick={() => setError('')} style={styles.closeBtn}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div style={styles.tabs}>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            style={{ ...styles.tab, ...(activeTab === 'users' ? styles.tabActive : {}) }}
          >
            <Users size={16} />
            <span>User & Access Management ({usersList.length})</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          style={{ ...styles.tab, ...(activeTab === 'matrix' ? styles.tabActive : {}) }}
        >
          <Shield size={16} />
          <span>RBAC Permissions Matrix</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          style={{ ...styles.tab, ...(activeTab === 'profile' ? styles.tabActive : {}) }}
        >
          <User size={16} />
          <span>My Profile & Security</span>
        </button>
      </div>

      {/* TAB: ADMIN USER ACCESS CONTROL */}
      {activeTab === 'users' && isAdmin && (
        loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : (
          <div style={styles.tableCard}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>User / Username</th>
                  <th>Employee Code & Dept</th>
                  <th>Assigned Role (RBAC)</th>
                  <th>Account Status</th>
                  <th>Joined</th>
                  <th>Access Action</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => {
                  const isSelf = u.id === user.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={styles.cellBold}>
                          {u.first_name} {u.last_name}{' '}
                          {isSelf && <span style={styles.selfTag}>YOU</span>}
                        </div>
                        <div style={styles.cellMuted}>
                          @{u.username} · {u.email}
                        </div>
                      </td>
                      <td>
                        <span style={styles.cellCode}>
                          {u.employee_profile?.employee_code || 'N/A'}
                        </span>
                        <div style={styles.cellMuted}>
                          {u.employee_profile?.department || 'General'}
                        </div>
                      </td>
                      <td>
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                          style={{
                            ...styles.roleSelect,
                            opacity: isSelf ? 0.6 : 1,
                          }}
                          aria-label={`Role for ${u.username}`}
                        >
                          {ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span
                          style={{
                            ...styles.statusBadge,
                            backgroundColor: u.is_active
                              ? 'rgba(16, 185, 129, 0.14)'
                              : 'rgba(239, 68, 68, 0.14)',
                            color: u.is_active ? '#34D399' : '#F87171',
                          }}
                        >
                          {u.is_active ? 'ACTIVE' : 'SUSPENDED'}
                        </span>
                      </td>
                      <td style={styles.cellMuted}>
                        {new Date(u.date_joined).toLocaleDateString()}
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleActive(u)}
                          style={{
                            ...styles.toggleBtn,
                            opacity: isSelf ? 0.45 : 1,
                            color: u.is_active ? '#F87171' : '#34D399',
                          }}
                        >
                          {u.is_active ? <UserX size={13} /> : <UserCheck size={13} />}
                          <span>{u.is_active ? 'Suspend' : 'Activate'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* TAB: RBAC PERMISSIONS MATRIX */}
      {activeTab === 'matrix' && (
        loading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : (
          <div style={styles.tableCard}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>Role</th>
                  <th>CRM</th>
                  <th>Inventory</th>
                  <th>Purchasing</th>
                  <th>Sales</th>
                  <th>Billing</th>
                  <th>Settings</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => {
                  const isMyRole = row.role === user?.role;
                  return (
                    <tr
                      key={row.role}
                      style={
                        isMyRole
                          ? { backgroundColor: 'rgba(59, 130, 246, 0.08)' }
                          : undefined
                      }
                    >
                      <td>
                        <div style={styles.cellBold}>
                          {row.label} {isMyRole && <span style={styles.selfTag}>YOUR ROLE</span>}
                        </div>
                        <div style={styles.cellMuted}>{row.description}</div>
                      </td>
                      <td><span style={styles.permPill}>{row.modules.crm}</span></td>
                      <td><span style={styles.permPill}>{row.modules.inventory}</span></td>
                      <td><span style={styles.permPill}>{row.modules.purchasing}</span></td>
                      <td><span style={styles.permPill}>{row.modules.sales}</span></td>
                      <td><span style={styles.permPill}>{row.modules.billing}</span></td>
                      <td><span style={styles.permPill}>{row.modules.settings}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* TAB: MY PROFILE & PASSWORD */}
      {activeTab === 'profile' && (
        <div style={styles.profileGrid}>
          <form onSubmit={handleSaveProfile} style={styles.card}>
            <h3 style={styles.cardTitle}>
              <User size={16} color="#38BDF8" />
              <span>Personal Profile</span>
            </h3>
            <div style={styles.field}>
              <label style={styles.label}>First Name</label>
              <input
                type="text"
                value={profileForm.first_name}
                onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                style={styles.input}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Last Name</label>
              <input
                type="text"
                value={profileForm.last_name}
                onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                style={styles.input}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Work Phone</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                style={styles.input}
              />
            </div>
            <button type="submit" style={styles.btnPrimary}>
              Save Profile Changes
            </button>
          </form>

          <form onSubmit={handleChangePassword} style={styles.card}>
            <h3 style={styles.cardTitle}>
              <KeyRound size={16} color="#F59E0B" />
              <span>Update Password</span>
            </h3>
            <div style={styles.field}>
              <label style={styles.label}>Current Password</label>
              <input
                type="password"
                required
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                style={styles.input}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                style={styles.input}
              />
            </div>
            <button type="submit" style={styles.btnSecondary}>
              <Lock size={14} />
              <span>Change Password</span>
            </button>
          </form>
        </div>
      )}

      {/* Modal: Provision User */}
      {showCreateUser && (
        <div style={styles.modalOverlay} onClick={() => setShowCreateUser(false)}>
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3>Provision New Team Member</h3>
              <button type="button" onClick={() => setShowCreateUser(false)} style={styles.iconBtn}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateUser} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label style={styles.label}>Username</label>
                  <input
                    type="text"
                    required
                    value={newUser.username}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Work Email</label>
                  <input
                    type="email"
                    required
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    style={styles.input}
                  />
                </div>
              </div>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label style={styles.label}>First Name</label>
                  <input
                    type="text"
                    required
                    value={newUser.first_name}
                    onChange={(e) => setNewUser({ ...newUser, first_name: e.target.value })}
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Last Name</label>
                  <input
                    type="text"
                    required
                    value={newUser.last_name}
                    onChange={(e) => setNewUser({ ...newUser, last_name: e.target.value })}
                    style={styles.input}
                  />
                </div>
              </div>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label style={styles.label}>RBAC Role</label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    style={styles.input}
                  >
                    {ROLES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Department</label>
                  <input
                    type="text"
                    value={newUser.department}
                    onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
                    style={styles.input}
                  />
                </div>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Initial Password</label>
                <input
                  type="text"
                  required
                  minLength={8}
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  style={styles.input}
                />
              </div>
              <div style={styles.modalActions}>
                <button type="button" onClick={() => setShowCreateUser(false)} style={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" style={styles.btnPrimary}>
                  Create User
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
  container: { maxWidth: '1200px', margin: '0 auto', padding: '24px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  title: { fontSize: '22px', fontWeight: '700', color: '#0F172A', margin: 0 },
  subtitle: { fontSize: '13px', color: '#475569', marginTop: '4px' },
  btnPrimary: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
    backgroundColor: '#172A54', color: '#FFFFFF', border: 'none', padding: '9px 16px',
    borderRadius: '8px', fontWeight: '600', fontSize: '13px', cursor: 'pointer',
  },
  btnSecondary: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
    padding: '9px 14px', backgroundColor: '#F1F5F9', border: '1px solid #CBD5E1',
    borderRadius: '8px', color: '#1E293B', cursor: 'pointer', fontSize: '13px', fontWeight: '500',
  },
  alertSuccess: {
    display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid #059669', color: '#34D399', padding: '10px 14px', borderRadius: '8px',
    marginBottom: '16px', fontSize: '13px',
  },
  alertError: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid #B91C1C', color: '#F87171',
    padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px',
  },
  closeBtn: { background: 'none', border: 'none', color: '#F87171', cursor: 'pointer' },
  tabs: { display: 'flex', gap: '8px', borderBottom: '1px solid #D5E0EE', marginBottom: '20px' },
  tab: {
    display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px',
    backgroundColor: 'transparent', border: 'none', borderBottom: '2px solid transparent',
    color: '#64748B', fontSize: '13.5px', fontWeight: '500', cursor: 'pointer',
  },
  tabActive: { color: '#172A54', borderBottom: '2px solid #172A54', fontWeight: '600' },
  tableCard: { backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #D5E0EE', overflow: 'hidden', boxShadow: '0 2px 10px rgba(23, 42, 84, 0.04)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' },
  cellBold: { fontWeight: '600', color: '#0F172A' },
  cellMuted: { color: '#64748B', fontSize: '12px', marginTop: '2px' },
  cellCode: { fontFamily: 'monospace', color: '#1E3A6D', fontWeight: '600', fontSize: '12.5px' },
  selfTag: {
    marginLeft: '6px', fontSize: '10px', fontWeight: '700', padding: '1px 6px',
    borderRadius: '4px', backgroundColor: '#E0E7FF', color: '#172A54',
  },
  roleSelect: {
    backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '6px',
    color: '#0F172A', padding: '5px 10px', fontSize: '12.5px', fontWeight: '500', cursor: 'pointer',
  },
  statusBadge: {
    display: 'inline-block', padding: '3px 8px', borderRadius: '4px',
    fontSize: '11px', fontWeight: '700', textTransform: 'uppercase',
  },
  toggleBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '5px', backgroundColor: '#F8FAFC',
    border: '1px solid #CBD5E1', padding: '5px 10px', borderRadius: '6px',
    fontSize: '12px', fontWeight: '500', cursor: 'pointer',
  },
  permPill: {
    display: 'inline-block', padding: '3px 8px', borderRadius: '5px',
    backgroundColor: '#F1F5F9', color: '#1E293B', fontSize: '11.5px', fontWeight: '500',
  },
  profileGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' },
  card: {
    backgroundColor: '#FFFFFF', border: '1px solid #D5E0EE', borderRadius: '12px',
    padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px',
  },
  cardTitle: {
    display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px',
    fontWeight: '600', color: '#0F172A', margin: 0, paddingBottom: '12px', borderBottom: '1px solid #E2E8F0',
  },
  field: { flex: 1, display: 'flex', flexDirection: 'column', gap: '5px' },
  label: { fontSize: '12px', fontWeight: '500', color: '#334155' },
  input: {
    backgroundColor: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: '7px',
    padding: '9px 12px', color: '#0F172A', fontSize: '13.5px', outline: 'none',
  },
  modalOverlay: {
    position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)',
    backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
  },
  modalCard: {
    backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #D5E0EE',
    width: '100%', maxWidth: '520px', padding: '24px', color: '#0F172A',
    boxShadow: '0 24px 60px rgba(23, 42, 84, 0.2)',
  },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' },
  iconBtn: { background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  formRow: { display: 'flex', gap: '12px' },
  modalActions: { display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' },
};
