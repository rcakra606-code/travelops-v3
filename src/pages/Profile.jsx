import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { useUsers } from '../context/UserContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { validatePasswordAgainstPolicy } from '../utils/passwordPolicy';
import { useTours } from '../context/TourContext';
import { useSales } from '../context/SalesContext';
import { useOvertimes } from '../context/OvertimeContext';
import { useDocuments } from '../context/DocumentContext';
import { supabase } from '../supabaseClient';
import { 
  User, Mail, Shield, Key, CheckCircle2, AlertTriangle, 
  Eye, EyeOff, Smartphone, Monitor, Laptop, Globe, Clock, 
  Palette, Copy, Check, Activity, LogOut, RefreshCw, 
  Briefcase, Calendar, ArrowUpRight, Trash2, X
} from 'lucide-react';

const AVATAR_GRADIENTS = [
  { id: 'cyan', name: 'Sky Cyan', gradient: 'linear-gradient(135deg, #0ea5e9, #2563eb)', color: '#0ea5e9' },
  { id: 'emerald', name: 'Emerald', gradient: 'linear-gradient(135deg, #10b981, #059669)', color: '#10b981' },
  { id: 'sunset', name: 'Sunset Rose', gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)', color: '#f59e0b' },
  { id: 'violet', name: 'Royal Violet', gradient: 'linear-gradient(135deg, #8b5cf6, #6366f1)', color: '#8b5cf6' },
  { id: 'indigo', name: 'Neon Indigo', gradient: 'linear-gradient(135deg, #00d4ff, #7928ca)', color: '#00d4ff' }
];

const Profile = () => {
  const { user, setUser, forceLogoutAll } = useAuth();
  const { updateUser } = useUsers();
  const { settings } = useSettings();
  const { toast } = useToast();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const isLight = theme === 'light';
  const neonBlue = isLight ? '#0284c7' : '#38bdf8';

  // Domain contexts for operational telemetry
  const { tours = [] } = useTours() || {};
  const { sales = [] } = useSales() || {};
  const { overtimes = [] } = useOvertimes() || {};
  const { documents = [] } = useDocuments() || {};

  const [activeTab, setActiveTab] = useState('identity'); // 'identity' | 'security' | 'sessions' | 'activity'

  // Avatar Gradient preference
  const [selectedGradient, setSelectedGradient] = useState(() => {
    return localStorage.getItem('travelops_avatar_gradient') || AVATAR_GRADIENTS[0].gradient;
  });

  // Copied UUID feedback state
  const [copiedUuid, setCopiedUuid] = useState(false);

  // Form State (Controlled with fallback to authenticated user state)
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);

  const effectiveName = nameInput !== '' ? nameInput : (user?.name || '');
  const effectiveEmail = emailInput !== '' ? emailInput : (user?.email || '');

  // Security Form State
  const [securityData, setSecurityData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);

  // Active Sessions State
  const [activeSessions, setActiveSessions] = useState([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [showRevokeAllConfirm, setShowRevokeAllConfirm] = useState(false);
  const currentSessionId = useMemo(() => localStorage.getItem('travelops_session_id') || '', []);

  // Copy User ID to clipboard
  const handleCopyId = () => {
    if (user?.id) {
      navigator.clipboard.writeText(user.id);
      setCopiedUuid(true);
      toast.success('User UUID copied to clipboard');
      setTimeout(() => setCopiedUuid(false), 2000);
    }
  };

  // Change avatar gradient
  const handleSelectGradient = (gradient) => {
    setSelectedGradient(gradient);
    localStorage.setItem('travelops_avatar_gradient', gradient);
    toast.success('Avatar theme updated!');
  };

  // Save personal details
  const handlePersonalSave = async (e) => {
    e.preventDefault();
    if (!effectiveName.trim()) {
      toast.error('Full Name cannot be empty.');
      return;
    }
    if (!effectiveEmail.trim()) {
      toast.error('Email Address cannot be empty.');
      return;
    }

    try {
      setIsSavingPersonal(true);
      if (user?.id) {
        const res = await updateUser(user.id, {
          name: effectiveName.trim(),
          email: effectiveEmail.trim()
        });

        if (res?.success) {
          if (setUser) {
            setUser(prev => ({ ...prev, name: effectiveName.trim(), email: effectiveEmail.trim() }));
          }
          toast.success('Profile identity updated successfully!');
        } else {
          toast.error(res?.error || 'Failed to update profile.');
        }
      }
    } catch (err) {
      toast.error(err?.message || 'Error updating profile details.');
    } finally {
      setIsSavingPersonal(false);
    }
  };

  // Password Security Form Handlers
  const handleSecurityChange = (e) => {
    setSecurityData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const passwordChecks = useMemo(() => {
    const minLen = Math.min(64, Math.max(6, Number(settings?.passwordMinLength) || 8));
    return {
      length: securityData.newPassword.length >= minLen,
      capitalSmall: /[a-z]/.test(securityData.newPassword) && /[A-Z]/.test(securityData.newPassword),
      number: /[0-9]/.test(securityData.newPassword),
      symbol: /[^a-zA-Z0-9]/.test(securityData.newPassword)
    };
  }, [securityData.newPassword, settings?.passwordMinLength]);

  const handleSecuritySave = async (e) => {
    e.preventDefault();
    if (!securityData.newPassword) {
      toast.warning('Please enter a new password.');
      return;
    }
    const policyCheck = validatePasswordAgainstPolicy(securityData.newPassword, settings);
    if (!policyCheck.valid) {
      toast.warning(policyCheck.error);
      return;
    }
    if (securityData.newPassword !== securityData.confirmPassword) {
      toast.error('New passwords do not match. Please double-check.');
      return;
    }

    try {
      setIsSavingSecurity(true);
      // 1. Direct Supabase Client update for active session
      const { error: authError } = await supabase.auth.updateUser({
        password: securityData.newPassword
      });
      if (authError) throw authError;

      // 2. Clear must_change_password flag on user's own profile row (RLS allows self update on non-privileged columns)
      if (user?.id) {
        const { error: dbErr } = await supabase
          .from('travelops_users')
          .update({ must_change_password: false })
          .eq('id', user.id);
        if (dbErr) throw dbErr;
        if (setUser) {
          setUser(prev => ({ ...prev, mustChangePassword: false }));
        }
      }

      toast.success('Password updated successfully! Next logins will use this password.');
      setSecurityData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err?.message || 'Failed to update password.');
    } finally {
      setIsSavingSecurity(false);
    }
  };

  // Load Active Sessions effect
  useEffect(() => {
    let cancelled = false;
    if (activeTab === 'sessions' && user?.id) {
      const fetchSessions = async () => {
        try {
          const { data, error } = await supabase
            .from('user_sessions')
            .select('*')
            .eq('user_id', user.id)
            .order('last_active', { ascending: false });

          if (!cancelled && !error && data) {
            setActiveSessions(data);
          }
        } catch (err) {
          console.warn('Could not load user sessions:', err.message);
        }
      };
      fetchSessions();
    }
    return () => { cancelled = true; };
  }, [activeTab, user]);

  // Manual session reload button handler
  const handleReloadSessions = async () => {
    if (!user?.id) return;
    try {
      setIsLoadingSessions(true);
      const { data, error } = await supabase
        .from('user_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('last_active', { ascending: false });

      if (error) throw error;
      setActiveSessions(data || []);
      toast.success('Session telemetry refreshed.');
    } catch (err) {
      toast.error('Failed to reload sessions: ' + err.message);
    } finally {
      setIsLoadingSessions(false);
    }
  };

  // Revoke an individual session
  const handleRevokeSession = async (sessionId) => {
    try {
      const { error } = await supabase.from('user_sessions').delete().eq('id', sessionId);
      if (error) throw error;
      setActiveSessions(prev => prev.filter(s => s.id !== sessionId));
      toast.success('Session disconnected successfully.');
    } catch (err) {
      toast.error('Failed to revoke session: ' + err.message);
    }
  };

  // Revoke all other sessions
  const handleRevokeAllOtherSessions = () => {
    setShowRevokeAllConfirm(true);
  };

  const performRevokeAllOtherSessions = async () => {
    setShowRevokeAllConfirm(false);
    try {
      const res = await forceLogoutAll(currentSessionId);
      if (!res?.success) {
        throw new Error(res?.message || 'Failed to revoke sessions');
      }

      if (currentSessionId) {
        setActiveSessions(prev => prev.filter(s => s.id === currentSessionId));
      } else {
        setActiveSessions([]);
      }
      toast.success('All other devices have been signed out.');
    } catch (err) {
      toast.error('Failed to disconnect sessions: ' + err.message);
    }
  };

  // --- Operational Activity Telemetry ---
  const myToursCount = useMemo(() => {
    if (!user?.name) return 0;
    const name = user.name.toLowerCase().trim();
    return tours.filter(t => 
      (t.staffName && t.staffName.toLowerCase().trim() === name) ||
      (t.internals?.staffName && t.internals.staffName.toLowerCase().trim() === name) ||
      (t.pic && t.pic.toLowerCase().trim() === name)
    ).length;
  }, [tours, user]);

  const mySalesCount = useMemo(() => {
    if (!user?.name) return 0;
    const name = user.name.toLowerCase().trim();
    return sales.filter(s => s.staffName && s.staffName.toLowerCase().trim() === name).length;
  }, [sales, user]);

  const myOvertimeCount = useMemo(() => {
    if (!user?.name) return 0;
    const name = user.name.toLowerCase().trim();
    return overtimes.filter(o => o.staff && o.staff.toLowerCase().trim() === name).length;
  }, [overtimes, user]);

  const myDocumentsCount = useMemo(() => {
    if (!user?.name) return 0;
    const name = user.name.toLowerCase().trim();
    return documents.filter(d => d.staff && d.staff.toLowerCase().trim() === name).length;
  }, [documents, user]);

  const totalContributions = myToursCount + mySalesCount + myOvertimeCount + myDocumentsCount;

  // Initials generator
  const initials = useMemo(() => {
    if (!effectiveName) return 'OP';
    const parts = effectiveName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [effectiveName]);

  // Role style helper
  const roleBadgeColor = useMemo(() => {
    if (user?.role === 'Admin') return '#ef4444';
    if (user?.role === 'Manager') return neonBlue;
    return '#10b981';
  }, [user, neonBlue]);

  return (
    <>
      <div className="page-container fade-in" style={{ maxWidth: '1100px', margin: '0 auto' }}>

            {/* HERO PROFILE IDENTITY CARD (Restrained, Zero Blurred Glow Orb) */}
            <div className="card" style={{
              marginBottom: '1rem',
              borderRadius: 'var(--radius-lg)',
              padding: '1.35rem 1.5rem',
              border: '1px solid var(--border)',
              background: 'var(--bg-card)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
                  
                  {/* Clean Avatar */}
                  <div style={{ position: 'relative' }}>
                    <div style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '50%',
                      background: selectedGradient,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.65rem',
                      fontWeight: '800',
                      color: '#ffffff',
                      border: '2px solid var(--border)'
                    }}>
                      {initials}
                    </div>
                  </div>

                  {/* Profile Metadata */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
                        {effectiveName || 'TravelOps Operator'}
                      </h1>
                      <span className="badge" style={{ 
                        background: `${roleBadgeColor}18`, 
                        color: roleBadgeColor, 
                        border: `1px solid ${roleBadgeColor}36`,
                        fontSize: '0.785rem',
                        fontWeight: '700'
                      }}>
                        {user?.role || 'Staff'}
                      </span>
                      <span className="badge badge-success" style={{ fontSize: '0.785rem' }}>
                        <span className="pulse-dot pulse-dot-green" /> {user?.status || 'Active'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem', flexWrap: 'wrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Mail size={14} color="var(--text-muted)" /> {effectiveEmail || 'operator@travelops.com'}
                      </span>
                      <span>•</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Clock size={14} color="var(--text-muted)" /> Last Sign In: {user?.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Active Now'}
                      </span>
                    </div>

                    {/* Operator UUID Quick Copy */}
                    <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', fontFamily: 'monospace' }}>
                        ID: {user?.id ? `${user.id.slice(0, 16)}...` : 'System ID'}
                      </span>
                      <button 
                        type="button" 
                        onClick={handleCopyId}
                        title="Copy UUID"
                        style={{ background: 'none', border: 'none', color: neonBlue, cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '2px 4px', borderRadius: '4px' }}
                      >
                        {copiedUuid ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
                      </button>
                    </div>

                  </div>
                </div>

                {/* Password Change Flag Banner */}
                {user?.mustChangePassword && (
                  <div style={{ 
                    background: 'rgba(245, 158, 11, 0.12)', 
                    border: '1px solid rgba(245, 158, 11, 0.35)', 
                    padding: '0.85rem 1.25rem', 
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    maxWidth: '360px'
                  }}>
                    <AlertTriangle size={20} color="#f59e0b" style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-main)' }}>
                      <strong>Action Required:</strong> A temporary password is in effect. Please update your password in the Security tab.
                    </div>
                  </div>
                )}

              </div>
            </div>

            {/* CONSOLIDATED OPERATOR METADATA STRIP (Replaces 4 Redundant Static Cards) */}
            <div
              className="card"
              style={{
                padding: 0,
                marginBottom: '1.25rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                overflow: 'hidden'
              }}
            >
              <div style={{ padding: '0.9rem 1.1rem', borderRight: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Shield size={13} color={roleBadgeColor} /> Assigned Authority
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                  {user?.role || 'Staff'} Level
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  {user?.role === 'Admin' ? 'Full governance & master controls' : user?.role === 'Manager' ? 'Operational approvals & supervision' : 'Frontline booking & operations'}
                </div>
              </div>

              <div style={{ padding: '0.9rem 1.1rem', borderRight: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Key size={13} color={user?.mustChangePassword ? 'var(--warning)' : 'var(--success)'} /> Security Status
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: user?.mustChangePassword ? 'var(--warning)' : 'var(--success)', marginTop: '0.3rem' }}>
                  {user?.mustChangePassword ? 'Pending Update' : 'Compliant'}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  {user?.mustChangePassword ? 'Temporary password must be replaced' : 'Authentication credentials active'}
                </div>
              </div>

              <div style={{ padding: '0.9rem 1.1rem', borderRight: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Smartphone size={13} color="var(--primary)" /> Connected Devices
                </div>
                <div className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                  {activeSessions.length || 1} Active Session{activeSessions.length !== 1 ? 's' : ''}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  Current browser verified &amp; active
                </div>
              </div>

              <div style={{ padding: '0.9rem 1.1rem', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Activity size={13} color="var(--primary)" /> Operational Footprint
                </div>
                <div className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.3rem' }}>
                  {totalContributions} Entries
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  Tours, sales, documents &amp; overtime
                </div>
              </div>
            </div>

            {/* UNIFIED TAB SUB-NAV BAR */}
            <div role="tablist" aria-label="Profile Sections" className="tabs-container" style={{ marginBottom: '1.25rem' }}>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'identity'}
                className={`tab-btn ${activeTab === 'identity' ? 'active' : ''}`}
                onClick={() => setActiveTab('identity')}
              >
                <User size={15} /> Identity &amp; Profile
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'security'}
                className={`tab-btn ${activeTab === 'security' ? 'active' : ''}`}
                onClick={() => setActiveTab('security')}
              >
                <Key size={15} /> Security &amp; Password
                {user?.mustChangePassword && (
                  <span style={{ background: 'var(--warning)', width: '7px', height: '7px', borderRadius: '50%' }} />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sessions'}
                className={`tab-btn ${activeTab === 'sessions' ? 'active' : ''}`}
                onClick={() => setActiveTab('sessions')}
              >
                <Smartphone size={15} /> Connected Devices ({activeSessions.length || 1})
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'activity'}
                className={`tab-btn ${activeTab === 'activity' ? 'active' : ''}`}
                onClick={() => setActiveTab('activity')}
              >
                <Activity size={15} /> Work &amp; Telemetry ({totalContributions})
              </button>
            </div>

            {/* TAB CONTENT 1: IDENTITY & PROFILE */}
            {activeTab === 'identity' && (
              <div className="card fade-in" style={{ borderRadius: '18px', padding: '2rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 1fr) 2fr', gap: '2.5rem' }}>
                  
                  {/* Left Column: Avatar & Gradient Studio */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderRight: '1px solid var(--border)', paddingRight: '2rem' }}>
                    <div>
                      <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.15rem', color: 'var(--text-main)', fontWeight: '700' }}>
                        Avatar Studio
                      </h3>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.825rem' }}>
                        Personalize your avatar gradient theme across all system modules.
                      </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                      <div style={{ 
                        width: '64px', 
                        height: '64px', 
                        borderRadius: '50%', 
                        background: selectedGradient,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.6rem',
                        fontWeight: '800',
                        color: '#ffffff',
                        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)'
                      }}>
                        {initials}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-main)' }}>Current Theme</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Auto-synced locally</div>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: '600' }}>
                        <Palette size={14} style={{ display: 'inline', marginRight: '4px' }} /> Preset Themes
                      </label>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {AVATAR_GRADIENTS.map(th => (
                          <button
                            key={th.id}
                            type="button"
                            onClick={() => handleSelectGradient(th.gradient)}
                            title={th.name}
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: th.gradient,
                              border: selectedGradient === th.gradient ? '2px solid #ffffff' : '1px solid transparent',
                              boxShadow: selectedGradient === th.gradient ? `0 0 10px ${th.color}` : 'none',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            {selectedGradient === th.gradient && <Check size={14} color="#ffffff" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ background: 'var(--bg-surface)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '0.8rem' }}>
                      <div style={{ color: 'var(--text-main)', fontWeight: '600', marginBottom: '0.35rem' }}>Role Scope</div>
                      <div style={{ color: 'var(--text-muted)', lineHeight: '1.4' }}>
                        Your role determines module access, approval workflows, and data visibility rules across TravelOps.
                      </div>
                    </div>

                  </div>

                  {/* Right Column: Profile Form */}
                  <div>
                    <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.15rem', color: 'var(--text-main)', fontWeight: '700' }}>
                      Operator Identity Information
                    </h3>
                    <p style={{ margin: '0 0 1.5rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      Update your canonical display name and contact email for operations notifications.
                    </p>

                    <form onSubmit={handlePersonalSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      
                      {/* Operator UUID (Read-only) */}
                      <div className="input-group">
                        <label style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                          Operator ID (System Identifier)
                        </label>
                        <div style={{ position: 'relative' }}>
                          <input 
                            type="text" 
                            value={user?.id || ''} 
                            disabled
                            style={{ 
                              width: '100%', 
                              background: 'var(--bg-surface)', 
                              border: '1px solid var(--border)', 
                              color: 'var(--text-muted)',
                              fontFamily: 'monospace',
                              fontSize: '0.85rem',
                              padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                              borderRadius: '10px'
                            }} 
                          />
                          <button
                            type="button"
                            onClick={handleCopyId}
                            style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: neonBlue, cursor: 'pointer' }}
                            title="Copy UUID"
                          >
                            {copiedUuid ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
                          </button>
                        </div>
                      </div>

                      {/* Full Name */}
                      <div className="input-group">
                        <label style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                          Full Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input 
                          type="text" 
                          value={effectiveName} 
                          onChange={e => setNameInput(e.target.value)}
                          required
                          placeholder="e.g. Raden Cakra"
                          style={{ 
                            width: '100%', 
                            background: 'var(--bg-card)', 
                            border: '1px solid var(--border)', 
                            color: 'var(--text-main)',
                            fontSize: '0.9rem',
                            padding: '0.65rem 0.85rem',
                            borderRadius: '10px'
                          }} 
                        />
                      </div>

                      {/* Email Address */}
                      <div className="input-group">
                        <label style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                          Email Address (Authentication & Alert Routing) <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input 
                          type="email" 
                          value={effectiveEmail} 
                          onChange={e => setEmailInput(e.target.value)}
                          required
                          placeholder="operator@travelops.com"
                          style={{ 
                            width: '100%', 
                            background: 'var(--bg-card)', 
                            border: '1px solid var(--border)', 
                            color: 'var(--text-main)',
                            fontSize: '0.9rem',
                            padding: '0.65rem 0.85rem',
                            borderRadius: '10px'
                          }} 
                        />
                        <div style={{ color: '#10b981', fontSize: '0.785rem', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem' }}>
                          <CheckCircle2 size={13} /> Active Supabase authentication identity
                        </div>
                      </div>

                      {/* Role & System Level */}
                      <div className="input-group">
                        <label style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                          Assigned Security Role
                        </label>
                        <input 
                          type="text" 
                          value={`${user?.role || 'Staff'} (Governed by System Administrator)`} 
                          disabled
                          style={{ 
                            width: '100%', 
                            background: 'var(--bg-surface)', 
                            border: '1px solid var(--border)', 
                            color: 'var(--text-muted)',
                            fontSize: '0.85rem',
                            padding: '0.65rem 0.85rem',
                            borderRadius: '10px'
                          }} 
                        />
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)' }}>
                        <button 
                          type="submit" 
                          className="btn btn-primary"
                          disabled={isSavingPersonal}
                          style={{ 
                            background: neonBlue, 
                            borderColor: neonBlue, 
                            color: '#ffffff', 
                            padding: '0.65rem 1.75rem',
                            borderRadius: '10px',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                          }}
                        >
                          {isSavingPersonal ? <RefreshCw size={15} className="spin" /> : <CheckCircle2 size={15} />}
                          Save Identity Changes
                        </button>
                      </div>

                    </form>
                  </div>

                </div>
              </div>
            )}

            {/* TAB CONTENT 2: SECURITY & PASSWORD */}
            {activeTab === 'security' && (
              <div className="card fade-in" style={{ borderRadius: '18px', padding: '2rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}>
                <div style={{ maxWidth: '640px', margin: '0 auto' }}>
                  
                  <div style={{ marginBottom: '1.75rem', textAlign: 'center' }}>
                    <div style={{ 
                      width: '48px', 
                      height: '48px', 
                      borderRadius: '14px', 
                      background: `${neonBlue}18`, 
                      color: neonBlue, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      margin: '0 auto 0.75rem auto'
                    }}>
                      <Key size={24} />
                    </div>
                    <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.35rem', color: 'var(--text-main)', fontWeight: '800' }}>
                      Update Security Password
                    </h3>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      Manage your personal authentication credentials. Changing your password updates your Supabase authentication profile.
                    </p>
                  </div>

                  <form onSubmit={handleSecuritySave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    
                    {/* Current Password (Optional Verification) */}
                    <div className="input-group">
                      <label style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                        Current Password
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input 
                          type={showCurrentPassword ? "text" : "password"} 
                          name="currentPassword"
                          value={securityData.currentPassword}
                          onChange={handleSecurityChange}
                          placeholder="Enter your current password"
                          style={{ 
                            width: '100%', 
                            background: 'var(--bg-card)', 
                            border: '1px solid var(--border)', 
                            color: 'var(--text-main)',
                            padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                            borderRadius: '10px'
                          }} 
                        />
                        <button 
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                        >
                          {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* New Password */}
                    <div className="input-group">
                      <label style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                        New Password <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input 
                          type={showNewPassword ? "text" : "password"} 
                          name="newPassword"
                          value={securityData.newPassword}
                          onChange={handleSecurityChange}
                          required
                          placeholder="Minimum 8 characters"
                          style={{ 
                            width: '100%', 
                            background: 'var(--bg-card)', 
                            border: '1px solid var(--border)', 
                            color: 'var(--text-main)',
                            padding: '0.65rem 2.5rem 0.65rem 0.85rem',
                            borderRadius: '10px'
                          }} 
                        />
                        <button 
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                        >
                          {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>

                      {/* Live Password Rules Indicator */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.65rem', background: 'var(--bg-surface)', padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                        <span style={{ color: passwordChecks.length ? '#10b981' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.785rem' }}>
                          {passwordChecks.length ? <CheckCircle2 size={13} /> : <X size={13} />} At least 8 characters
                        </span>
                        <span style={{ color: passwordChecks.capitalSmall ? '#10b981' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.785rem' }}>
                          {passwordChecks.capitalSmall ? <CheckCircle2 size={13} /> : <X size={13} />} Upper & lower case
                        </span>
                        <span style={{ color: passwordChecks.number ? '#10b981' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.785rem' }}>
                          {passwordChecks.number ? <CheckCircle2 size={13} /> : <X size={13} />} Number (0-9)
                        </span>
                        <span style={{ color: passwordChecks.symbol ? '#10b981' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.785rem' }}>
                          {passwordChecks.symbol ? <CheckCircle2 size={13} /> : <X size={13} />} Special character (!@#)
                        </span>
                      </div>
                    </div>

                    {/* Confirm New Password */}
                    <div className="input-group">
                      <label style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                        Confirm New Password <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input 
                          type={showConfirmPassword ? "text" : "password"} 
                          name="confirmPassword"
                          value={securityData.confirmPassword}
                          onChange={handleSecurityChange}
                          required
                          placeholder="Re-type new password"
                          style={{ 
                            width: '100%', 
                            background: 'var(--bg-card)', 
                            border: '1px solid var(--border)', 
                            color: 'var(--text-main)',
                            padding: '0.65rem 4rem 0.65rem 0.85rem',
                            borderRadius: '10px'
                          }} 
                        />
                        <div style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          {securityData.confirmPassword && (
                            securityData.newPassword === securityData.confirmPassword ? (
                              <CheckCircle2 size={16} color="#10b981" />
                            ) : (
                              <X size={16} color="#ef4444" />
                            )
                          )}
                          <button 
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
                          >
                            {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)' }}>
                      <button 
                        type="submit" 
                        className="btn btn-primary"
                        disabled={isSavingSecurity}
                        style={{ 
                          background: neonBlue, 
                          borderColor: neonBlue, 
                          color: '#ffffff', 
                          padding: '0.65rem 1.75rem',
                          borderRadius: '10px',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}
                      >
                        {isSavingSecurity ? <RefreshCw size={15} className="spin" /> : <Key size={15} />}
                        Update Security Credentials
                      </button>
                    </div>

                  </form>
                </div>
              </div>
            )}

            {/* TAB CONTENT 3: CONNECTED DEVICES & SESSIONS */}
            {activeTab === 'sessions' && (
              <div className="card fade-in" style={{ borderRadius: '18px', padding: '2rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.25rem', color: 'var(--text-main)', fontWeight: '700' }}>
                      Active Browser Sessions
                    </h3>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      Review active login sessions and authorized client devices.
                    </p>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      type="button" 
                      onClick={handleReloadSessions} 
                      className="btn"
                      disabled={isLoadingSessions}
                      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-main)', borderRadius: '8px', padding: '0.5rem 0.85rem', fontSize: '0.8rem' }}
                    >
                      <RefreshCw size={14} className={isLoadingSessions ? 'spin' : ''} /> Refresh
                    </button>
                    
                    {activeSessions.length > 1 && (
                      <button 
                        type="button" 
                        onClick={handleRevokeAllOtherSessions} 
                        className="btn"
                        style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', borderRadius: '8px', padding: '0.5rem 0.85rem', fontSize: '0.8rem', fontWeight: '600' }}
                      >
                        <LogOut size={14} /> Disconnect Other Devices
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {activeSessions.map((session) => {
                    const isCurrent = session.id === currentSessionId;
                    return (
                      <div 
                        key={session.id}
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'space-between', 
                          padding: '1.25rem', 
                          borderRadius: '12px', 
                          background: isCurrent ? `${neonBlue}0e` : 'var(--bg-surface)', 
                          border: `1px solid ${isCurrent ? `${neonBlue}38` : 'var(--border)'}`,
                          flexWrap: 'wrap',
                          gap: '1rem'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{ 
                            width: '42px', 
                            height: '42px', 
                            borderRadius: '10px', 
                            background: isCurrent ? `${neonBlue}20` : 'rgba(255, 255, 255, 0.05)', 
                            color: isCurrent ? neonBlue : 'var(--text-muted)', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center' 
                          }}>
                            {session.device?.toLowerCase().includes('mobile') ? (
                              <Smartphone size={20} />
                            ) : session.device?.toLowerCase().includes('mac') || session.device?.toLowerCase().includes('laptop') ? (
                              <Laptop size={20} />
                            ) : (
                              <Monitor size={20} />
                            )}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '0.95rem' }}>
                                {session.device || 'Workstation Desktop'}
                              </span>
                              {isCurrent ? (
                                <span className="badge badge-success" style={{ fontSize: '0.72rem' }}>
                                  <span className="pulse-dot pulse-dot-green" /> This Device (Active Now)
                                </span>
                              ) : (
                                <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.08)', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                                  Connected
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '3px', display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                              <span>{session.os || 'Unknown OS'}</span>
                              <span>•</span>
                              <span>{session.browser || 'Web Browser'}</span>
                              <span>•</span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <Globe size={11} /> {session.ip || '127.0.0.1'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{ fontSize: '0.785rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                            <div>Last Active</div>
                            <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>
                              {session.last_active ? new Date(session.last_active).toLocaleString() : 'Just now'}
                            </div>
                          </div>

                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => handleRevokeSession(session.id)}
                              className="action-btn delete"
                              title="Revoke and Disconnect Session"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {activeSessions.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                      No remote sessions detected. Current session active.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT 4: WORK & OPERATIONAL TELEMETRY */}
            {activeTab === 'activity' && (
              <div className="card fade-in" style={{ borderRadius: '18px', padding: '2rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }}>
                <div style={{ marginBottom: '1.5rem' }}>
                  <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.25rem', color: 'var(--text-main)', fontWeight: '700' }}>
                    Personal Operational Contributions
                  </h3>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Real-time tally of operational bookings, claims, and documents assigned to or logged by you.
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
                  
                  {/* Tours Card */}
                  <div 
                    onClick={() => navigate('/tours')}
                    style={{ 
                      background: 'var(--bg-surface)', 
                      border: '1px solid var(--border)', 
                      borderRadius: '14px', 
                      padding: '1.25rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = neonBlue}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: `${neonBlue}18`, color: neonBlue, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Briefcase size={18} />
                      </div>
                      <ArrowUpRight size={16} color="var(--text-muted)" />
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-main)' }}>
                      {myToursCount}
                    </div>
                    <div style={{ fontSize: '0.825rem', fontWeight: '600', color: 'var(--text-main)', marginTop: '4px' }}>
                      Assigned Tours
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Field operations & departures
                    </div>
                  </div>

                  {/* Sales Card */}
                  <div 
                    onClick={() => navigate('/sales-input')}
                    style={{ 
                      background: 'var(--bg-surface)', 
                      border: '1px solid var(--border)', 
                      borderRadius: '14px', 
                      padding: '1.25rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = '#10b981'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Activity size={18} />
                      </div>
                      <ArrowUpRight size={16} color="var(--text-muted)" />
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-main)' }}>
                      {mySalesCount}
                    </div>
                    <div style={{ fontSize: '0.825rem', fontWeight: '600', color: 'var(--text-main)', marginTop: '4px' }}>
                      Sales Transactions
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Logged sales & client bookings
                    </div>
                  </div>

                  {/* Overtime Card */}
                  <div 
                    onClick={() => navigate('/overtime')}
                    style={{ 
                      background: 'var(--bg-surface)', 
                      border: '1px solid var(--border)', 
                      borderRadius: '14px', 
                      padding: '1.25rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = '#f59e0b'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Calendar size={18} />
                      </div>
                      <ArrowUpRight size={16} color="var(--text-muted)" />
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-main)' }}>
                      {myOvertimeCount}
                    </div>
                    <div style={{ fontSize: '0.825rem', fontWeight: '600', color: 'var(--text-main)', marginTop: '4px' }}>
                      Overtime Submissions
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      After-hours operational shifts
                    </div>
                  </div>

                  {/* Documents Card */}
                  <div 
                    onClick={() => navigate('/documents')}
                    style={{ 
                      background: 'var(--bg-surface)', 
                      border: '1px solid var(--border)', 
                      borderRadius: '14px', 
                      padding: '1.25rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = '#8b5cf6'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Globe size={18} />
                      </div>
                      <ArrowUpRight size={16} color="var(--text-muted)" />
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-main)' }}>
                      {myDocumentsCount}
                    </div>
                    <div style={{ fontSize: '0.825rem', fontWeight: '600', color: 'var(--text-main)', marginTop: '4px' }}>
                      Travel Documents
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Visas & passport consignments
                    </div>
                  </div>

                </div>
              </div>
            )}

      </div>

      <ConfirmModal
        isOpen={showRevokeAllConfirm}
        title="Disconnect Other Sessions?"
        message="Disconnect all other logged-in sessions? Only this browser will remain signed in."
        confirmText="Disconnect All"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={performRevokeAllOtherSessions}
        onCancel={() => setShowRevokeAllConfirm(false)}
      />
    </>
  );
};

export default Profile;
