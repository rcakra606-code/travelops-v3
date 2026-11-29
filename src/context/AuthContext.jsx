import { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { logSystemAction } from '../utils/logger';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutName, setLogoutName] = useState('');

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
          await supabase.auth.signOut();
          setUser(null);
        }
      } catch (err) {
        console.error("Failed to load user profile", err);
        setUser(null);
      }
    } else {
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    return () => subscription.unsubscribe();
  }, [handleSession]);

  const login = async (email, password) => {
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
        await supabase.auth.signOut();
        return { success: false, message: 'User profile not found in system.' };
      }

      if (data.status !== 'Active') {
        await supabase.auth.signOut();
        return { success: false, message: 'Your account is inactive. Contact administrator.' };
      }

      if (data.is_locked) {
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
          // Fallback to local dev server if relative fetch fails depending on setup
          const baseUrl = window.location.origin.includes('localhost:5173') ? 'http://localhost:3000' : '';
          const res = await fetch(`${baseUrl}/api/client-info`);
          const ipData = await res.json();
          ip = ipData.ip;
        } catch (e) {
          console.warn('Could not fetch client IP', e);
        }

        // Generate unique local session tracking ID
        const sessionId = crypto.randomUUID();
        localStorage.setItem('travelops_session_id', sessionId);

        await supabase.from('user_sessions').insert([{
          id: sessionId,
          user_id: data.id,
          session_token: authData.session?.access_token || '',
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

      setUser(loggedInUser);
      logSystemAction(loggedInUser, 'Login', 'User successfully logged in via Supabase Auth');
      
      return { success: true, user: loggedInUser };
    } catch (err) {
      console.error(err);
      return { success: false, message: 'Server error during login' };
    }
  };

  const logout = useCallback(async (reason = null) => {
    setLogoutName(user?.name || 'TravelOps User');
    setIsLoggingOut(true);
    
    if (reason) {
      try {
        sessionStorage.setItem('travelops_logout_reason', reason);
      } catch {
        // Ignore
      }
    }

    // Remove session from DB
    const sessionId = localStorage.getItem('travelops_session_id');
    if (sessionId) {
      await supabase.from('user_sessions').delete().eq('id', sessionId);
      localStorage.removeItem('travelops_session_id');
    }

    await supabase.auth.signOut();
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

  const forceLogoutAll = async () => {
    return {
      success: false,
      message: 'Force logout will be managed via Supabase Admin Dashboard in V4.1'
    };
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
