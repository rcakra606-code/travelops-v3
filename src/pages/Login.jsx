import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useZodForm } from '../hooks/useZodForm';
import { loginFormSchema } from '../schemas/formSchemas';
import {
  Compass,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Search,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  Plane,
  Loader2,
  WifiOff,
  AlertTriangle
} from 'lucide-react';
import loginBg from '../assets/login-bg.jpg';

const REMEMBER_EMAIL_KEY = 'travelops_remembered_email';

const WORKSPACE_HIGHLIGHTS = [
  {
    icon: Plane,
    accent: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    title: 'Operasional Multi-Divisi Terpadu',
    description: 'Kelola manifest Tour, Hotel, Cruise, Visa & Dokumen, hingga SIM/eSIM dalam satu workspace.'
  },
  {
    icon: Sparkles,
    accent: '#a78bfa',
    bg: 'rgba(167, 139, 250, 0.14)',
    title: 'AI Copilot & Smart Parsers',
    description: 'Ekstrak form pendaftaran tour, tiket pesawat, dan brosur cruise menjadi data siap pakai secara instan.'
  },
  {
    icon: ShieldCheck,
    accent: '#10b981',
    bg: 'rgba(16, 185, 129, 0.14)',
    title: 'Kontrol Sesi & Executive BI',
    description: 'Pantau target sales, komisi, SLA visa, serta lacak riwayat sesi aktif dengan akses berbasis peran.'
  }
];

function readRememberedEmail() {
  try {
    return localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

const Login = () => {
  const [initialEmail] = useState(readRememberedEmail);
  const [rememberEmail, setRememberEmail] = useState(() => Boolean(initialEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [showResetHint, setShowResetHint] = useState(false);
  const [error, setError] = useState('');
  const [logoutNotice] = useState(() => {
    try {
      const reason = sessionStorage.getItem('travelops_logout_reason');
      if (reason) {
        sessionStorage.removeItem('travelops_logout_reason');
        return reason;
      }
    } catch {
      // Ignore storage failures
    }
    return '';
  });

  const { user, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isOnline } = useNetworkStatus();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit: handleFormSubmit,
    formState: { errors, isSubmitting: isLoading }
  } = useZodForm(loginFormSchema, {
    defaultValues: { email: initialEmail, password: '' }
  });

  if (user) {
    return <Navigate to="/" replace />;
  }

  const isLight = theme === 'light';
  const passwordRegistration = register('password');

  const handleCapsLockCheck = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(Boolean(e.getModifierState('CapsLock')));
    }
  };

  const onSubmit = async ({ email, password }) => {
    setError('');

    try {
      if (rememberEmail && email) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    try {
      const result = await login(email, password);
      if (result.success) {
        navigate('/');
      } else {
        setError(result.message || 'Email atau password tidak sesuai. Silakan periksa kembali.');
      }
    } catch {
      setError('Terjadi kendala saat masuk ke workspace. Silakan coba lagi.');
    }
  };

  return (
    <div className="login-page">
      {/* Ambient Travel Photo + Theme-Aware Gradient Veil & Orbs */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${loginBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          opacity: isLight ? 0.18 : 0.3,
          zIndex: 0
        }}
      />
      <div className="login-overlay" aria-hidden="true" />
      <div className="login-orb login-orb-primary" aria-hidden="true" />
      <div className="login-orb login-orb-accent" aria-hidden="true" />

      {/* Top Utility Header */}
      <header className="login-topbar">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.4rem 0.85rem',
            borderRadius: '9999px',
            background: isLight ? 'rgba(255, 255, 255, 0.72)' : 'rgba(15, 23, 42, 0.56)',
            border: '1px solid var(--glass-border)',
            backdropFilter: 'blur(12px)',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--text-muted)'
          }}
        >
          {isOnline ? (
            <>
              <span className="pulse-dot pulse-dot-green" />
              <span>Sistem Online · Koneksi Terenkripsi</span>
            </>
          ) : (
            <>
              <WifiOff size={13} color="#f59e0b" />
              <span style={{ color: isLight ? '#b45309' : '#fbbf24' }}>Offline · Menunggu Jaringan</span>
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Link
            to="/track"
            className="btn btn-secondary"
            style={{
              padding: '0.48rem 0.95rem',
              fontSize: '0.78rem',
              borderRadius: '9999px'
            }}
          >
            <Search size={14} color="var(--primary)" />
            <span>Portal Status Tamu</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isLight ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
            title={isLight ? 'Obsidian Dark Mode' : 'Sky Light Mode'}
            className="btn btn-secondary"
            style={{
              width: '38px',
              height: '38px',
              padding: 0,
              borderRadius: '9999px'
            }}
          >
            {isLight ? <Moon size={16} color="var(--primary)" /> : <Sun size={16} color="#38bdf8" />}
          </button>
        </div>
      </header>

      {/* Main Split Stage */}
      <main className="login-stage">
        <div className="login-shell">
          {/* Left Editorial Operations Showcase (Desktop >= 900px) */}
          <section className="login-showcase" aria-label="Ringkasan Platform TravelOps">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1.35rem' }}>
              <div className="login-logo">
                <Compass size={26} strokeWidth={2.2} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span
                    style={{
                      fontSize: '1.55rem',
                      fontWeight: 800,
                      letterSpacing: '-0.03em',
                      color: 'var(--text-main)',
                      lineHeight: 1.1
                    }}
                  >
                    TravelOps
                  </span>
                  <span
                    className="badge badge-primary font-bold"
                    style={{ fontSize: '0.68rem', padding: '0.12rem 0.5rem' }}
                  >
                    V4
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'var(--text-subtle)'
                  }}
                >
                  Operations Suite
                </span>
              </div>
            </div>

            <h1
              style={{
                fontSize: 'clamp(1.75rem, 2.8vw, 2.35rem)',
                fontWeight: 800,
                lineHeight: 1.18,
                letterSpacing: '-0.03em',
                color: 'var(--text-main)',
                margin: '0 0 0.85rem'
              }}
            >
              Kendalikan seluruh{' '}
              <span className="gradient-text">operasional travel</span>{' '}
              dalam satu workspace.
            </h1>

            <p
              style={{
                fontSize: '0.94rem',
                lineHeight: 1.62,
                color: 'var(--text-muted)',
                margin: 0,
                maxWidth: '500px'
              }}
            >
              Platform operasional internal untuk mengelola perjalanan grup &amp; privat, dokumen visa, hotel, cruise,
              perangkat roaming, hingga analitik profit secara real-time.
            </p>

            <div className="login-feature-list">
              {WORKSPACE_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="login-feature-item">
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: item.bg,
                        color: item.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '1px'
                      }}
                    >
                      <Icon size={18} strokeWidth={2.1} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.15rem' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '0.78rem', lineHeight: 1.45, color: 'var(--text-muted)' }}>
                        {item.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Elevated Glass Sign-In Card */}
          <section className="login-box glass" aria-label="Formulir Masuk Staff">
            {/* Compact Brand Header on Mobile / Tablet */}
            <div className="login-mobile-brand">
              <div className="login-logo" style={{ width: '42px', height: '42px', borderRadius: '12px' }}>
                <Compass size={22} strokeWidth={2.2} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                    TravelOps
                  </span>
                  <span className="badge badge-primary font-bold" style={{ fontSize: '0.65rem', padding: '0.1rem 0.45rem' }}>
                    V4
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Operations Suite</div>
              </div>
            </div>

            <div style={{ marginBottom: '1.35rem' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'var(--primary)',
                  background: 'var(--primary-soft)',
                  padding: '0.24rem 0.65rem',
                  borderRadius: '9999px',
                  marginBottom: '0.65rem'
                }}
              >
                Staff Workspace Access
              </span>
              <h2
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: 'var(--text-main)',
                  margin: '0 0 0.35rem'
                }}
              >
                Masuk ke Akun Kerja
              </h2>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Silakan masukkan kredensial Anda untuk mengakses dashboard operasional.
              </p>
            </div>

            {!isOnline && (
              <div
                role="alert"
                style={{
                  backgroundColor: isLight ? '#fffbeb' : 'rgba(245, 158, 11, 0.14)',
                  color: isLight ? '#b45309' : '#fbbf24',
                  border: `1px solid ${isLight ? '#fde68a' : 'rgba(245, 158, 11, 0.35)'}`,
                  padding: '0.75rem 0.9rem',
                  borderRadius: '11px',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  fontSize: '0.8rem'
                }}
              >
                <WifiOff size={16} style={{ flexShrink: 0 }} />
                <span>Koneksi internet terputus. Sambungkan jaringan terlebih dahulu.</span>
              </div>
            )}

            {logoutNotice && (
              <div
                role="alert"
                style={{
                  backgroundColor: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.14)',
                  color: isLight ? '#b45309' : '#fbbf24',
                  border: `1px solid ${isLight ? '#fde68a' : 'rgba(245, 158, 11, 0.35)'}`,
                  padding: '0.75rem 0.9rem',
                  borderRadius: '11px',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  fontSize: '0.8rem'
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{logoutNotice}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  backgroundColor: isLight ? '#fff1f2' : 'rgba(244, 63, 94, 0.14)',
                  color: isLight ? '#be123c' : '#fb7185',
                  border: `1px solid ${isLight ? '#fecdd3' : 'rgba(244, 63, 94, 0.32)'}`,
                  padding: '0.75rem 0.9rem',
                  borderRadius: '11px',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  fontSize: '0.8rem'
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit(onSubmit)} noValidate>
              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label htmlFor="login-email">Email Kerja</label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={16}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      left: '0.95rem',
                      color: 'var(--primary)',
                      pointerEvents: 'none',
                      zIndex: 1
                    }}
                  />
                  <input
                    id="login-email"
                    type="email"
                    {...register('email')}
                    placeholder="nama@agency.com"
                    style={{ paddingLeft: '2.65rem', width: '100%' }}
                    autoComplete="email"
                    autoFocus={!initialEmail}
                    aria-invalid={Boolean(errors.email)}
                  />
                </div>
                {errors.email && (
                  <span style={{ fontSize: '0.75rem', color: isLight ? '#e11d48' : '#fb7185', fontWeight: 500 }}>
                    {errors.email.message}
                  </span>
                )}
              </div>

              <div className="input-group" style={{ marginBottom: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <label htmlFor="login-password">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowResetHint((prev) => !prev)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: 'var(--primary)',
                      cursor: 'pointer'
                    }}
                  >
                    Lupa password?
                  </button>
                </div>

                <div style={{ position: 'relative' }}>
                  <Lock
                    size={16}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      left: '0.95rem',
                      color: 'var(--primary)',
                      pointerEvents: 'none',
                      zIndex: 1
                    }}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    {...passwordRegistration}
                    placeholder="Masukkan password Anda"
                    style={{ paddingLeft: '2.65rem', paddingRight: '2.75rem', width: '100%' }}
                    autoComplete="current-password"
                    autoFocus={Boolean(initialEmail)}
                    onKeyUp={handleCapsLockCheck}
                    onKeyDown={handleCapsLockCheck}
                    onBlur={(e) => {
                      passwordRegistration.onBlur?.(e);
                      setCapsLockOn(false);
                    }}
                    aria-invalid={Boolean(errors.password)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      right: '0.75rem',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '0.25rem',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {capsLockOn && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: isLight ? '#b45309' : '#fbbf24'
                    }}
                  >
                    <AlertTriangle size={12} />
                    <span>Caps Lock aktif</span>
                  </div>
                )}

                {errors.password && (
                  <span style={{ fontSize: '0.75rem', color: isLight ? '#e11d48' : '#fb7185', fontWeight: 500 }}>
                    {errors.password.message}
                  </span>
                )}
              </div>

              {showResetHint && (
                <div
                  style={{
                    marginBottom: '0.95rem',
                    padding: '0.68rem 0.85rem',
                    borderRadius: '10px',
                    background: isLight ? '#f0f7ff' : 'rgba(56, 189, 248, 0.08)',
                    border: '1px solid var(--border)',
                    fontSize: '0.76rem',
                    lineHeight: 1.45,
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem'
                  }}
                >
                  <HelpCircle size={15} color="var(--primary)" style={{ flexShrink: 0, marginTop: '1px' }} />
                  <span>
                    Hubungi Administrator sistem di menu <strong style={{ color: 'var(--text-main)' }}>Tim &amp; Hak Akses</strong> untuk reset password sementara.
                  </span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1.25rem'
                }}
              >
                <label
                  htmlFor="login-remember-email"
                  title="Hanya menyimpan alamat email kerja di browser ini (password tidak disimpan)"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.79rem',
                    fontWeight: 500,
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}
                >
                  <input
                    id="login-remember-email"
                    type="checkbox"
                    className="login-checkbox"
                    checked={rememberEmail}
                    onChange={(e) => setRememberEmail(e.target.checked)}
                  />
                  <span>Ingat email kerja saya</span>
                </label>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{
                  width: '100%',
                  height: '46px',
                  borderRadius: '12px',
                  fontSize: '0.92rem',
                  fontWeight: 700
                }}
                disabled={isLoading || !isOnline}
              >
                {isLoading ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Loader2 size={16} className="animate-spin" />
                    Memverifikasi sesi...
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                    Masuk ke Workspace <ArrowRight size={16} />
                  </span>
                )}
              </button>
            </form>

            {/* Guest Tracker Concierge Card */}
            <div
              style={{
                marginTop: '1.35rem',
                padding: '0.85rem 0.95rem',
                borderRadius: '12px',
                background: isLight ? '#f0f7ff' : 'rgba(56, 189, 248, 0.08)',
                border: `1px solid ${isLight ? 'rgba(2, 132, 199, 0.2)' : 'rgba(56, 189, 248, 0.2)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem'
              }}
            >
              <div>
                <div style={{ fontSize: '0.79rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Cek status perjalanan atau visa tamu?
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                  Portal publik tersedia tanpa akun.
                </div>
              </div>
              <Link
                to="/track"
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: 'var(--primary)',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  padding: '0.38rem 0.65rem',
                  borderRadius: '8px',
                  background: isLight ? 'rgba(255, 255, 255, 0.85)' : 'rgba(15, 23, 42, 0.55)',
                  border: '1px solid var(--border)'
                }}
              >
                Buka Tracker <ArrowRight size={13} />
              </Link>
            </div>
          </section>
        </div>
      </main>

      <footer className="login-footer-meta">
        TravelOps V4 Operations Suite · Dilindungi Supabase Auth &amp; Role-Based Access Control
      </footer>
    </div>
  );
};

export default Login;
