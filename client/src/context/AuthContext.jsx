import { createContext, useCallback, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem('staffsync_token');
    setUser(null);
    setEmployee(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('staffsync_token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const data = await fetchCurrentUser();
      setUser(data.user);
      setEmployee(data.employee);
    } catch (error) {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();

    const handleUnauthorized = () => clearSession();
    window.addEventListener('staffsync:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('staffsync:unauthorized', handleUnauthorized);
  }, [refreshProfile, clearSession]);

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    localStorage.setItem('staffsync_token', data.token);
    setUser(data.user);
    setEmployee(data.employee);
    return data;
  };

  const register = async (payload) => {
    const data = await registerUser(payload);
    localStorage.setItem('staffsync_token', data.token);
    setUser(data.user);
    setEmployee(data.employee);
    return data;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore network errors on stateless logout
    } finally {
      clearSession();
    }
  };

  const updateEmployeeState = (updatedEmployee) => {
    setEmployee(updatedEmployee);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        employee,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshProfile,
        updateEmployeeState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
