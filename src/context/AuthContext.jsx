import { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { logSystemAction } from '../utils/logger';

const AuthContext = createContext();

const LAST_ACTIVITY_KEY = 'travelops_last_activity';
const LOGOUT_REASON_KEY = 'travelops_logout_reason';

function clearLastActivity() {
  try {
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function refreshLastActivity() {
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function clearLogoutReason() {
  try {
    sessionStorage.removeItem(LOGOUT_REASON_KEY);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

async function hashSessionToken(rawToken) {
  if (!rawToken) return '';
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(rawToken);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `sha256:${hex.slice(0, 24)}`;
    }
  } catch {
    // Fallback if subtle crypto unavailable
  }
  return 'redacted';
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutName, setLogoutName] = useState('');
  const isLoggingInRef = useRef(false);

  const handleSession = useCallback(async (session) => {
    if (session && session.user) {
      try {
        const { data } = await supabase
          .from('travelops_users')
          .select('*')
          .ilike('email', session.user.email)
          .single();

        if (data && !data.is_locked && data.status === 'Active') {
          setUser({
            id: data.id,
            name: data.name,
            email: data.email,
            role: data.role,
            status: data.status,
            mustChangePassword: data.must_change_password
          });
        } else {
          clearLastActivity();
          try {
            await supabase.auth.signOut();
          } catch (signOutErr) {
            console.error('Failed to sign out invalid session', signOutErr);
          }
          setUser(null);
        }
      } catch (err) {
        console.error("Failed to load user profile", err);
        setUser(null);
      }
    } else {
      clearLastActivity();
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const pendingTimers = new Set();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active) {
        handleSession(session);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isLoggingInRef.current) return;
      const timerId = setTimeout(() => {
        pendingTimers.delete(timerId);
        if (active && !isLoggingInRef.current) {
          handleSession(session);
        }
      }, 0);
      pendingTimers.add(timerId);
    });

    return () => {
      active = false;
      pendingTimers.forEach((timerId) => clearTimeout(timerId));
      pendingTimers.clear();
      subscription.unsubscribe();
    };
  }, [handleSession]);

  const login = async (email, password) => {
    isLoggingInRef.current = true;
    try {
      const loginEmail = email.trim();
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: password,
      });

      if (authError) {
        return { success: false, message: authError.message };
      }

      // Fetch user by email to verify they are active in our system
      const { data, error } = await supabase
        .from('travelops_users')
        .select('*')
        .ilike('email', loginEmail)
        .single();

      if (error || !data) {
        clearLastActivity();
        await supabase.auth.signOut();
        return { success: false, message: 'User profile not found in system.' };
      }

      if (data.status !== 'Active') {
        clearLastActivity();
        await supabase.auth.signOut();
        return { success: false, message: 'Your account is inactive. Contact administrator.' };
      }

      if (data.is_locked) {
        clearLastActivity();
        await supabase.auth.signOut();
        return { success: false, message: 'Account is locked! Please contact your administrator.' };
      }

      // Update last login
      await supabase
        .from('travelops_users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', data.id);

      const loggedInUser = {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        status: data.status,
        mustChangePassword: data.must_change_password
      };

      // Log session
      try {
        const uaModule = await import('ua-parser-js');
        const UAParserClass = uaModule.UAParser || uaModule.default || uaModule;
        const parser = typeof UAParserClass === 'function' ? new UAParserClass() : (UAParserClass.UAParser ? new UAParserClass.UAParser() : null);
        const result = parser && parser.getResult ? parser.getResult() : {};
        
        let ip = 'Unknown';
        try {
          const res = await fetch('/api/client-info');
          const ipData = await res.json();
          ip = ipData.ip;
        } catch (e) {
          console.warn('Could not fetch client IP', e);
        }

        // Generate unique local session tracking ID & hash token fingerprint (never store raw JWTs in DB)
        const sessionId = crypto.randomUUID();
        localStorage.setItem('travelops_session_id', sessionId);
        const tokenFingerprint = await hashSessionToken(authData.session?.access_token);

        await supabase.from('user_sessions').insert([{
          id: sessionId,
          user_id: data.id,
          session_token: tokenFingerprint,
          device: result.device.model || result.device.vendor || 'Desktop PC',
          os: `${result.os.name || 'Unknown OS'} ${result.os.version || ''}`.trim(),
          browser: `${result.browser.name || 'Unknown Browser'} ${result.browser.version || ''}`.trim(),
          ip: ip,
          location: 'Unknown',
          last_active: new Date().toISOString()
        }]);
      } catch (e) {
        console.error('Session logging failed', e);
      }

      await logSystemAction(loggedInUser, 'Login', 'User successfully logged in via Supabase Auth');
      refreshLastActivity();
      clearLogoutReason();
      setUser(loggedInUser);
      
      return { success: true, user: loggedInUser };
    } catch (err) {
      console.error(err);
      return { success: false, message: 'Server error during login' };
    } finally {
      isLoggingInRef.current = false;
    }
  };

  const logout = useCallback(async (reason = null) => {
    setLogoutName(user?.name || 'TravelOps User');
    setIsLoggingOut(true);
    clearLastActivity();
    
    if (reason) {
      try {
        sessionStorage.setItem(LOGOUT_REASON_KEY, reason);
      } catch {
        // Ignore
      }
    }

    // Remove session from DB
    try {
      const sessionId = localStorage.getItem('travelops_session_id');
      if (sessionId) {
        try {
          await supabase.from('user_sessions').delete().eq('id', sessionId);
        } finally {
          localStorage.removeItem('travelops_session_id');
        }
      }
    } catch (err) {
      console.error('Failed to remove user session', err);
    }

    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Failed to sign out from Supabase Auth', err);
    }

    setTimeout(() => {
      setUser(null);
      setIsLoggingOut(false);
      setLogoutName('');
    }, 1200);
  }, [user]);

  const verifySession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !user) {
      logout('Session expired or missing');
      return false;
    }
    
    // Quick DB check to ensure they weren't locked out or inactivated remotely
    const { data } = await supabase
      .from('travelops_users')
      .select('is_locked, status')
      .eq('id', user.id)
      .single();
      
    if (data?.is_locked) {
      logout('Account has been locked by Administrator');
      return false;
    }

    if (data?.status && data.status !== 'Active') {
      logout('Account has been inactivated by Administrator');
      return false;
    }
    return true;
  };

  const forceLogoutAll = async (currentSessionId = '') => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        return { success: false, message: 'No active session token available.' };
      }

      const res = await fetch('/api/auth/revoke-other-sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ currentSessionId: currentSessionId || undefined })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        return {
          success: false,
          message: data.error || 'Failed to revoke other active sessions.'
        };
      }
      return {
        success: true,
        message: data.message || 'All other active sessions have been revoked.'
      };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'Network error while revoking sessions.'
      };
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, verifySession, forceLogoutAll, loading, setUser }}>
      {!loading && children}
      {isLoggingOut && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'var(--bg-dark, #0f172a)', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', zIndex: 99999,
          color: 'var(--text-main)', animation: 'fadeIn 0.3s ease-out'
        }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '1rem', color: 'var(--primary)' }}>
            Goodbye, {logoutName || 'TravelOps User'}!
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>Logging you out securely...</p>
        </div>
      )}
    </AuthContext.Provider>
  );
};
