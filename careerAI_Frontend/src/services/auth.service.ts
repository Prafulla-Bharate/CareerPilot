import apiClient, { TokenManager } from '@/lib/axios';
import type { User, LoginRequest, RegisterRequest } from '@/types/api.types';

// ============================================
// Auth Service Implementation (Aligned to Backend Spec)
// ============================================

export const authService = {
  /**
   * Register new user
   */
    register: async (data: RegisterRequest): Promise<any> => {
      try {
        return await apiClient.post('/api/auth/register/', data);
      } catch (error: any) {
        if (error.response) {
          console.error('Registration error:', error.response.data);
        } else {
          console.error('Registration error:', error.message);
        }
        throw error;
      }
    },

  /**
   * Login user
   */
  login: async (data: LoginRequest): Promise<any> => {
    return apiClient.post('/api/auth/login/', data);
  },

  /**
   * Logout (frontend only: clear tokens)
   */
  logout: async (): Promise<any> => {
    // Send refresh token so backend can blacklist it
    const refresh = TokenManager.getRefreshToken();
    try {
      await apiClient.post('/api/auth/logout/', { refresh });
    } catch {
      // Ignore errors — clear local tokens regardless
    }
    TokenManager.clearTokens();
    localStorage.removeItem('user_data');
  },

  /**
   * Password reset (request reset email)
   */
  passwordReset: async (email: string): Promise<{ message: string }> => {
    return apiClient.post<{ message: string }>('/api/auth/forgot-password/', { email });
  },

  /**
   * Token refresh
   */
  refreshToken: async (refresh_token: string): Promise<{ access: string; refresh?: string }> => {
    return apiClient.post<{ access: string; refresh?: string }>('/api/auth/refresh/', { refresh: refresh_token });
  },

  /**
   * Reset password with token
   */
  resetPassword: async (data: { token: string; new_password: string; confirm_password: string }): Promise<any> => {
    return apiClient.post('/api/auth/reset-password/', data);
  },

  /**
   * Change password (authenticated)
   */
  changePassword: async (data: { current_password: string; new_password: string; confirm_password: string }): Promise<any> => {
    return apiClient.post('/api/auth/change-password/', data);
  },

  /**
   * Get current user profile
   */
  getCurrentUser: async (): Promise<User> => {
    return apiClient.get('/api/auth/user/');
  },
};


