import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

import { TokenManager } from '@/lib/axios';
import { authService } from '@/services/auth.service';
import type { User } from '@/types/api.types';

type AuthUser = User;

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<AuthUser>) => void;
  refreshUser: () => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
}

// Extract a human-readable message from an axios error, handling both
// field-level validation details and top-level error messages.
function extractErrorMessage(error: unknown): string {
  const errData = (error as { response?: { data?: { error?: { message?: string; details?: Record<string, string | string[]> } } }; message?: string })?.response?.data;
  if (errData?.error) {
    const { message, details } = errData.error;
    if (details && typeof details === 'object') {
      // Flatten field-level validation errors: { email: ["already exists."] }
      const fieldErrors = Object.entries(details as Record<string, string | string[]>)
        .map(([field, msgs]) => {
          const text = Array.isArray(msgs) ? msgs.join(' ') : String(msgs);
          return `${field}: ${text}`;
        })
        .join('. ');
      return fieldErrors || message || 'An error occurred.';
    }
    if (message) return String(message);
  }
  return (error as { message?: string })?.message || 'An unexpected error occurred.';
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // On mount: restore session from stored access token
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = TokenManager.getAccessToken();
        if (!token) return; // No token — not logged in
        // Fetch fresh user data (the axios interceptor will auto-refresh if needed)
        const userData = await authService.getCurrentUser();
        setUser(userData);
        setIsAuthenticated(true);
        localStorage.setItem('user_data', JSON.stringify(userData));
      } catch {
        // Token invalid/expired or refresh failed — clear everything
        setUser(null);
        setIsAuthenticated(false);
        TokenManager.clearTokens();
        localStorage.removeItem('user_data');
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // Backend returns { access, refresh, user }
      const response = await authService.login({ email, password });

      if (response.access) {
        TokenManager.setTokens(response.access, response.refresh || '');
      }

      // Prefer the user object already in the login response; fall back to a
      // separate /me request only if the backend didn't include it.
      const userData: AuthUser = response.user ?? await authService.getCurrentUser();
      setUser(userData);
      setIsAuthenticated(true);
      localStorage.setItem('user_data', JSON.stringify(userData));
    } catch (error: unknown) {
      setIsAuthenticated(false);
      throw new Error(extractErrorMessage(error));
    }
  };

  const register = async (userData: RegisterData) => {
    try {
      // Backend returns { access, refresh, user }
      const response = await authService.register(userData);

      if (response.access) {
        TokenManager.setTokens(response.access, response.refresh || '');
      }

      const newUser: AuthUser = response.user ?? await authService.getCurrentUser();
      setUser(newUser);
      setIsAuthenticated(true);
      localStorage.setItem('user_data', JSON.stringify(newUser));
    } catch (error: unknown) {
      setIsAuthenticated(false);
      throw new Error(extractErrorMessage(error));
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      TokenManager.clearTokens();
      localStorage.removeItem('user_data');
    }
  };

  const updateProfile = (data: Partial<AuthUser>) => {
    if (user) {
      const updated = { ...user, ...data };
      setUser(updated);
      localStorage.setItem('user_data', JSON.stringify(updated));
    }
  };

  // Force-refresh user data from backend (useful after profile edits)
  const refreshUser = async () => {
    try {
      const userData = await authService.getCurrentUser();
      setUser(userData);
      localStorage.setItem('user_data', JSON.stringify(userData));
    } catch {
      // Silently ignore refresh errors
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, register, logout, updateProfile, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
