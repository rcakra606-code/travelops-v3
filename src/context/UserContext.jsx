import { createContext, useContext, useCallback, useMemo, useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabaseClient';
import { logSystemAction } from '../utils/logger';
import { QUERY_KEYS } from '../lib/queryClient';
import { useAuth } from './AuthContext';

const UserContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useUsers = () => {
  const ctx = useContext(UserContext);
  const activate = ctx?.activate;
  useEffect(() => {
    activate?.();
  }, [activate]);
  return ctx;
};

const loadUsersFromDb = async () => {
  const { data, error } = await supabase
    .from('travelops_users')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  
  return (data || []).map(u => ({
    id: u.id,
    name: u.name || '',
    email: u.email || '',
    role: u.role || 'Staff',
    status: u.status || 'Active',
    isLocked: Boolean(u.is_locked),
    mustChangePassword: Boolean(u.must_change_password),
    lastLogin: u.last_login
  }));
};

export const UserProvider = ({ children }) => {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [activated, setActivated] = useState(false);

  const activate = useCallback(() => {
    setActivated(true);
  }, []);

  const { data: users = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.users,
    queryFn: loadUsersFromDb,
    enabled: Boolean(currentUser && activated),
    staleTime: 5 * 60 * 1000
  });

  const loading = isLoading || (Boolean(currentUser) && !activated);

  const fetchUsers = useCallback(async () => {
    try {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users });
      return { success: true };
    } catch (err) {
      console.error('Error fetching users:', err);
      return { success: false, error: err?.message || 'Failed to fetch users' };
    }
  }, [queryClient]);

  const getAuthHeaders = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const headers = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
    return headers;
  };

  const addUser = async (userObj) => {
    try {
      const headers = await getAuthHeaders();
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: userObj.name,
          email: userObj.email,
          role: userObj.role,
          status: userObj.status,
          password: userObj.password,
          mustChangePassword: userObj.mustChangePassword ?? false
        })
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.error);

      logSystemAction(currentUser, 'Create User', `Created new user ${userObj.email}`);
      await fetchUsers();
      return { success: true };
    } catch (err) {
      console.error('Error adding user:', err);
      return { success: false, error: err.message };
    }
  };

  const updateUser = async (id, updates) => {
    if (!id) {
      console.error("No ID provided to updateUser!");
      return { success: false, error: 'No ID provided' };
    }
    
    try {
      // If updating password, use the secure backend API
      if (updates.password) {
        const headers = await getAuthHeaders();
        const response = await fetch(`/api/admin/users/${id}/password`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ newPassword: updates.password })
        });
        const data = await response.json();
        if (!data.success) throw new Error(data.error);
        logSystemAction(currentUser, 'Update User', `Reset password for user ${id}`);
      }

      // Update user profile fields through secure admin endpoint
      const dbUpdates = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.email !== undefined) dbUpdates.email = updates.email;
      if (updates.role !== undefined) dbUpdates.role = updates.role;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.isLocked !== undefined) dbUpdates.is_locked = updates.isLocked;
      if (updates.mustChangePassword !== undefined) dbUpdates.must_change_password = updates.mustChangePassword;

      if (Object.keys(dbUpdates).length > 0) {
        let savedViaBackend = false;
        try {
          const headers = await getAuthHeaders();
          const response = await fetch(`/api/admin/users/${id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(dbUpdates)
          });
          const resData = await response.json().catch(() => ({}));
          if (response.ok && resData.success) {
            savedViaBackend = true;
          }
        } catch {
          savedViaBackend = false;
        }

        // Fallback to direct client update if backend is offline
        if (!savedViaBackend) {
          const { error } = await supabase
            .from('travelops_users')
            .update(dbUpdates)
            .eq('id', id);

          if (error) throw error;
        }

        logSystemAction(currentUser, 'Update User', `Updated user ${id}`);
      }

      await fetchUsers();
      return { success: true };
    } catch (err) {
      console.error('Error updating user:', err);
      return { success: false, error: err.message };
    }
  };

  const deleteUser = async (id) => {
    try {
      const headers = await getAuthHeaders();
      const response = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers
      });
      const data = await response.json();
      
      // If the backend says 'User not found', it means it's missing from Auth.
      // We still want to proceed and delete the orphaned record from the database.
      if (!data.success && !data.error?.includes('User not found')) {
        throw new Error(data.error);
      }

      // Delete from travelops_users explicitly just in case FK cascade is missing
      await supabase.from('travelops_users').delete().eq('id', id);

      logSystemAction(currentUser, 'Delete User', `Deleted user ${id}`);
      await fetchUsers();
      return { success: true };
    } catch (err) {
      console.error('Error deleting user:', err);
      return { success: false, error: err.message };
    }
  };

  const staffUsers = useMemo(
    () => (users || []).filter((u) => u.status === 'Active' && (u.role || '').toLowerCase() !== 'admin'),
    [users]
  );

  return (
    <UserContext.Provider value={{ 
      users, 
      staffUsers,
      addUser, 
      updateUser, 
      deleteUser, 
      fetchUsers, 
      loading,
      activate
    }}>
      {children}
    </UserContext.Provider>
  );
};
