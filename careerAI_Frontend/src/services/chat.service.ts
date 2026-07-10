import apiClient from '@/lib/axios';

// ============================================================
// Types
// ============================================================

export interface ChatAction {
  type: string;
  label: string;
  url: string;
}

export interface ChatResponse {
  message: string;
  conversation_id: string;
  suggestions: string[];
  actions: ChatAction[];
  related_topics: string[];
  timestamp: string;
}

export interface ChatMessageRequest {
  message: string;
  conversation_id?: string | null;
  context?: {
    current_page?: string;
    career_goal?: string;
    [key: string]: unknown;
  };
}

// ============================================================
// Chat Service
// ============================================================

export const chatService = {
  /**
   * Send a chat message to the AI backend.
   * Endpoint: POST /api/health/chat/
   */
  sendMessage: async (payload: ChatMessageRequest): Promise<ChatResponse> => {
    const res = await apiClient.post<{ success: boolean; data: ChatResponse }>(
      '/api/health/chat/',
      payload
    );
    // apiClient already unwraps data via interceptor — handle both shapes
    const data = (res as any)?.data ?? res;
    if (data?.success === false) {
      throw new Error(data?.error || 'Chat request failed');
    }
    // If interceptor unwraps to { success, data } shape
    if ('data' in data && data.success !== undefined) {
      return data.data as ChatResponse;
    }
    return data as ChatResponse;
  },
};
