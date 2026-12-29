import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getUsers, getCurrentUser, login as loginRequest } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem('dc_ops_session_token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser();
        const user = response.data?.data;
        if (!user) throw new Error('Unable to verify saved session.');
        setCurrentUser(user);
        setUsers(user.role === 'ADMIN' ? [] : [user]);
        setIsAuthenticated(true);
        if (user.role === 'ADMIN') await fetchUsers();
      } catch (error) {
        localStorage.removeItem('dc_ops_session_token');
        setCurrentUser(null);
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await getUsers();
      if (res.data?.success) {
        setUsers(res.data.data);
      }
    } catch (e) {
      console.error('Failed to load DC users:', e);
    }
  }, []);

  const login = async (username, password, role) => {
    const res = await loginRequest(username, password, role);
    if (!res.data?.success) {
      throw new Error(res.data?.message || 'Login failed');
    }
    const user = res.data.user;
    setUsers(user.role === 'ADMIN' ? [] : [user]);
    setCurrentUser(user);
    setIsAuthenticated(true);
    localStorage.setItem('dc_ops_session_token', res.data.token);
    if (user.role === 'ADMIN') await fetchUsers();
    return user;
  };

  const logout = () => {
    setCurrentUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('dc_ops_session_token');
  };

  const isAdmin = currentUser?.role === 'ADMIN';

  return (
    <AuthContext.Provider value={{ users, currentUser, login, logout, isAuthenticated, isAdmin, refreshUsers: fetchUsers, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
