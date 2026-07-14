import React, { createContext, useState, useEffect, useContext } from "react";
import { api } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check if user session already exists in localStorage
    const savedUser = api.getCurrentUser();
    if (savedUser) {
      setUser(savedUser);
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    setError(null);
    setLoading(true);
    try {
      const data = await api.login(email, password);
      setUser(data);
      setLoading(false);
      return data;
    } catch (err) {
      setError(err.message || "Failed to login");
      setLoading(false);
      throw err;
    }
  };

  const register = async (name, email, password) => {
    setError(null);
    setLoading(true);
    try {
      const data = await api.register(name, email, password);
      setUser(data);
      setLoading(false);
      return data;
    } catch (err) {
      setError(err.message || "Failed to register");
      setLoading(false);
      throw err;
    }
  };

  const logout = () => {
    api.logout();
    setUser(null);
  };

  const refreshUserBudget = (newBudget) => {
    setUser(prev => {
      if (!prev) return null;
      return { ...prev, carbonBudget: newBudget };
    });
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    refreshUserBudget,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
