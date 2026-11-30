import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('bizflow_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('bizflow_access_token'));
  const [loading, setLoading] = useState(true);

  // Verify and fetch latest profile on startup if token exists
  useEffect(() => {
    async function initAuth() {
      const storedToken = localStorage.getItem('bizflow_access_token');
      if (storedToken) {
        try {
          const profile = await authAPI.getMe(storedToken);
          setUser(profile);
          localStorage.setItem('bizflow_user', JSON.stringify(profile));
        } catch (err) {
          console.warn('Session expired or invalid:', err.message);
          logout();
        }
      }
      setLoading(false);
    }
    initAuth();
  }, []);

  const login = async (username, password) => {
    const data = await authAPI.login(username, password);
    setToken(data.access);
    localStorage.setItem('bizflow_access_token', data.access);
    localStorage.setItem('bizflow_refresh_token', data.refresh);

    // Fetch full profile with employee details
    const profile = await authAPI.getMe(data.access);
    setUser(profile);
    localStorage.setItem('bizflow_user', JSON.stringify(profile));
    return profile;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('bizflow_access_token');
    localStorage.removeItem('bizflow_refresh_token');
    localStorage.removeItem('bizflow_user');
  };

  const refreshUser = async () => {
    const storedToken = localStorage.getItem('bizflow_access_token');
    if (storedToken) {
      const profile = await authAPI.getMe(storedToken);
      setUser(profile);
      localStorage.setItem('bizflow_user', JSON.stringify(profile));
      return profile;
    }
    return null;
  };

  const value = {
    user,
    token,
    isAuthenticated: !!token && !!user,
    loading,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
