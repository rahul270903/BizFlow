import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from 'lucide-react';

const TEST_ACCOUNTS = [
  { username: 'sales_rep', password: 'Password123!', name: 'Alice', roleLabel: 'Sales Rep' },
  { username: 'admin', password: 'Password123!', name: 'System Admin', roleLabel: 'Admin' },
  { username: 'warehouse_user', password: 'Password123!', name: 'Charlie', roleLabel: 'Warehouse' },
  { username: 'finance_user', password: 'Password123!', name: 'Diana', roleLabel: 'Finance' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState('sales_rep');
  const [password, setPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedQuick, setSelectedQuick] = useState('sales_rep');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickAccount = (acc) => {
    setUsername(acc.username);
    setPassword(acc.password);
    setSelectedQuick(acc.username);
    setError('');
  };

  return (
    <div style={styles.canvas}>
      {/* Background organic waves */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        style={styles.bgWaves}
        aria-hidden="true"
      >
        <path
          d="M0,0 L1440,0 L1440,900 L0,900 Z"
          fill="#DDE6F2"
        />
        <path
          d="M0,180 C320,260 520,60 880,140 C1180,210 1320,90 1440,130 L1440,900 L0,900 Z"
          fill="#CFDCEB"
          opacity="0.7"
        />
        <path
          d="M0,480 C280,410 540,620 880,520 C1180,430 1320,560 1440,510 L1440,900 L0,900 Z"
          fill="#BACBE0"
          opacity="0.55"
        />
      </svg>

      <div style={styles.stage}>
        {/* LEFT FLOATING AUTH CARD */}
        <div style={styles.card}>
          {/* Layered navy/blue waves inside card */}
          <svg
            viewBox="0 0 500 620"
            preserveAspectRatio="none"
            style={styles.cardWaves}
            aria-hidden="true"
          >
            <rect width="500" height="620" fill="#D4E0EE" />
            <path
              d="M0,0 L500,0 L500,260 C390,290 290,210 180,270 C90,320 40,290 0,310 Z"
              fill="#1E3A6D"
            />
            <path
              d="M0,0 L500,0 L500,190 C380,235 260,150 150,215 C75,260 35,230 0,250 Z"
              fill="#172A54"
            />
            <path
              d="M0,250 C110,215 210,320 350,275 C430,250 475,275 500,260 L500,385 C390,415 280,350 170,400 C85,438 35,410 0,425 Z"
              fill="#5D82B4"
              opacity="0.55"
            />
          </svg>

          <div style={styles.cardContent}>
            {/* Brand */}
            <div style={styles.brandRow}>
              <img src="/bizflow-logo.jpg" alt="BizFlow" style={styles.brandLogo} />
              <div>
                <div style={styles.brandName}>
                  Biz<span style={{ color: '#38BDF8' }}>Flow</span>
                </div>
                <div style={styles.brandSub}>INTEGRATED CRM & ERP</div>
              </div>
            </div>

            <div style={styles.welcomeBlock}>
              <h1 style={styles.welcomeTitle}>Welcome back!</h1>
              <p style={styles.welcomeSub}>Sign in to access your workspace</p>
            </div>

            {error && (
              <div style={styles.errorBox} role="alert">
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.field}>
                <label htmlFor="login-username" style={styles.label}>
                  Username
                </label>
                <div style={styles.inputGroup}>
                  <input
                    id="login-username"
                    name="username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setSelectedQuick('');
                    }}
                    placeholder="Enter your username"
                    autoComplete="username"
                    required
                    style={styles.input}
                  />
                  <div style={styles.rightIconBox}>
                    <User size={16} color="#FFFFFF" />
                  </div>
                </div>
              </div>

              <div style={styles.field}>
                <label htmlFor="login-password" style={styles.label}>
                  Password
                </label>
                <div style={styles.inputGroup}>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    style={styles.input}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={styles.eyeBtn}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                  <div style={styles.rightIconBox}>
                    <Lock size={16} color="#FFFFFF" />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  ...styles.loginBtn,
                  opacity: submitting ? 0.85 : 1,
                }}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <span>Login Now</span>
                )}
              </button>
            </form>

            {/* Quick Test Accounts */}
            <div style={styles.dividerRow}>
              <span style={styles.dividerLine} />
              <span style={styles.dividerText}>QUICK TEST ACCOUNTS</span>
              <span style={styles.dividerLine} />
            </div>

            <div style={styles.quickGrid}>
              {TEST_ACCOUNTS.map((acc) => {
                const active = selectedQuick === acc.username;
                return (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => handleQuickAccount(acc)}
                    style={{
                      ...styles.quickBtn,
                      borderColor: active ? '#172A54' : '#94A3B8',
                      backgroundColor: active ? '#172A54' : 'rgba(255,255,255,0.65)',
                      color: active ? '#FFFFFF' : '#1E293B',
                    }}
                  >
                    <span style={{ fontWeight: '600' }}>{acc.name}</span>
                    <span style={{ fontSize: '10.5px', opacity: active ? 0.85 : 0.7 }}>
                      {acc.roleLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT WORKSPACE ILLUSTRATION */}
        <div style={styles.illustrationWrap} aria-hidden="true">
          <svg viewBox="0 0 380 300" style={styles.illustrationSvg}>
            {/* Soft window frames */}
            <rect x="75" y="30" width="95" height="125" rx="6" fill="#FFFFFF" opacity="0.65" />
            <rect x="182" y="30" width="95" height="125" rx="6" fill="#FFFFFF" opacity="0.45" />
            <line x1="75" y1="92" x2="170" y2="92" stroke="#DDE6F2" strokeWidth="3" />
            <line x1="122" y1="30" x2="122" y2="155" stroke="#DDE6F2" strokeWidth="3" />

            {/* Person */}
            <circle cx="205" cy="112" r="14" fill="#F4C7A1" />
            <path d="M191,108 C191,95 218,95 218,108 C218,102 205,100 191,108 Z" fill="#172A54" />
            <path d="M180,165 C180,138 230,138 230,165 Z" fill="#7D96B8" />

            {/* Chair & Desk */}
            <rect x="115" y="165" width="150" height="10" rx="4" fill="#172A54" />
            <rect x="128" y="175" width="10" height="80" rx="2" fill="#1E3A6D" />
            <rect x="242" y="175" width="10" height="80" rx="2" fill="#1E3A6D" />

            {/* Monitor */}
            <rect x="148" y="112" width="76" height="46" rx="5" fill="#172A54" />
            <rect x="153" y="117" width="66" height="36" rx="3" fill="#3B82F6" opacity="0.35" />
            <rect x="181" y="158" width="10" height="8" fill="#1E3A6D" />

            {/* Plant */}
            <rect x="92" y="143" width="22" height="22" rx="4" fill="#5D82B4" />
            <path d="M103,143 C90,125 84,115 92,106 C100,115 103,130 103,143 Z" fill="#172A54" />
            <path d="M103,143 C114,125 122,118 115,108 C107,118 103,130 103,143 Z" fill="#1E3A6D" />

            {/* Mug */}
            <rect x="236" y="148" width="14" height="17" rx="3" fill="#172A54" />
          </svg>
        </div>
      </div>
    </div>
  );
}

const styles = {
  canvas: {
    minHeight: '100vh',
    width: '100%',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '32px 24px',
    overflow: 'hidden',
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  },
  bgWaves: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    zIndex: 0,
  },
  stage: {
    position: 'relative',
    zIndex: 1,
    width: '100%',
    maxWidth: '1040px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '48px',
    flexWrap: 'wrap',
  },
  card: {
    position: 'relative',
    width: '100%',
    maxWidth: '450px',
    borderRadius: '18px',
    overflow: 'hidden',
    boxShadow: '0 24px 60px rgba(23, 42, 84, 0.22)',
    border: '1px solid rgba(255, 255, 255, 0.45)',
  },
  cardWaves: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    zIndex: 0,
  },
  cardContent: {
    position: 'relative',
    zIndex: 1,
    padding: '34px 34px 28px',
    display: 'flex',
    flexDirection: 'column',
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '26px',
  },
  brandLogo: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    objectFit: 'cover',
    border: '1px solid rgba(255,255,255,0.35)',
  },
  brandName: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: '-0.02em',
    lineHeight: 1.1,
  },
  brandSub: {
    fontSize: '9.5px',
    fontWeight: '600',
    color: '#CBD5E1',
    letterSpacing: '0.1em',
    marginTop: '2px',
  },
  welcomeBlock: {
    marginBottom: '22px',
  },
  welcomeTitle: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#FFFFFF',
    margin: '0 0 4px',
  },
  welcomeSub: {
    fontSize: '13px',
    color: '#E2E8F0',
    margin: 0,
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    color: '#FFFFFF',
    padding: '9px 12px',
    borderRadius: '8px',
    fontSize: '12.5px',
    marginBottom: '14px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
  },
  label: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#F1F5F9',
    textShadow: '0 1px 2px rgba(15, 23, 42, 0.35)',
  },
  inputGroup: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
  },
  input: {
    flex: 1,
    border: 'none',
    outline: 'none',
    padding: '11px 14px',
    fontSize: '13.5px',
    color: '#0F172A',
    backgroundColor: 'transparent',
  },
  eyeBtn: {
    background: 'none',
    border: 'none',
    color: '#64748B',
    cursor: 'pointer',
    padding: '0 10px',
    display: 'flex',
    alignItems: 'center',
  },
  rightIconBox: {
    width: '42px',
    height: '42px',
    backgroundColor: '#172A54',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  loginBtn: {
    marginTop: '6px',
    height: '42px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#172A54',
    color: '#FFFFFF',
    fontSize: '13.5px',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    boxShadow: '0 8px 18px rgba(23, 42, 84, 0.25)',
  },
  dividerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    margin: '18px 0 12px',
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    backgroundColor: 'rgba(30, 41, 59, 0.2)',
  },
  dividerText: {
    fontSize: '10px',
    fontWeight: '700',
    color: '#334155',
    letterSpacing: '0.06em',
  },
  quickGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px',
  },
  quickBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '2px',
    padding: '8px 10px',
    borderRadius: '8px',
    border: '1px solid',
    cursor: 'pointer',
    fontSize: '12px',
    textAlign: 'left',
  },
  illustrationWrap: {
    flex: 1,
    minWidth: '280px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationSvg: {
    width: '100%',
    maxWidth: '420px',
    height: 'auto',
  },
};
