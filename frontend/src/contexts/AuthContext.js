import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';

// Use relative URL for API calls - works with any domain
const API_URL = '/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [clientProfile, setClientProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  const checkAuth = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/me`, {
        withCredentials: true,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      setUser(response.data);
      
      // Load client profile if user is a client
      if (response.data?.role === 'client') {
        try {
          const profileRes = await axios.get(`${API_URL}/client-profile/me`, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
          });
          setClientProfile(profileRes.data);
        } catch (err) {
          // Profile might not exist yet
          setClientProfile(null);
        }
      }
    } catch (error) {
      setUser(null);
      setClientProfile(null);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    await checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    // CRITICAL: If returning from OAuth callback, skip the /me check.
    // AuthCallback will exchange the session_id and establish the session first.
    if (window.location.hash?.includes('session_id=')) {
      setLoading(false);
      return;
    }
    checkAuth();
  }, [checkAuth]);

  const login = async (email, password) => {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email,
      password,
    });
    setUser(response.data.user);
    localStorage.setItem('token', response.data.token);
    
    // Load client profile after login if client
    if (response.data.user?.role === 'client') {
      try {
        const profileRes = await axios.get(`${API_URL}/client-profile/me`, {
          headers: { Authorization: `Bearer ${response.data.token}` },
        });
        setClientProfile(profileRes.data);
      } catch (err) {
        setClientProfile(null);
      }
    }
    
    return response.data;
  };

  const register = async (email, password, name, role = 'client') => {
    const response = await axios.post(`${API_URL}/auth/register`, {
      email,
      password,
      name,
      role,
    });
    setUser(response.data.user);
    localStorage.setItem('token', response.data.token);
    return response.data;
  };

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/auth/logout`, {}, { withCredentials: true });
    } catch (error) {
      console.error('Logout error:', error);
    }
    setUser(null);
    setClientProfile(null);
    localStorage.removeItem('token');
  };

  const value = {
    user,
    setUser,
    clientProfile,
    setClientProfile,
    login,
    register,
    logout,
    loading,
    checkAuth,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
