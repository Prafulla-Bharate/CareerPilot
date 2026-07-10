import apiClient from '@/lib/axios';
import type {
  InterviewRoundDetail,
  InterviewAnswerSubmission,
  InterviewRoundSubmitResponse,
  InterviewRoundFeedback,
  InterviewSession,
} from '@/types/api.types';

export const handleApiError = (error: any): string => {
  if (error?.response?.data?.error?.message) return error.response.data.error.message;
  if (error?.response?.data?.detail) return error.response.data.detail;
  if (error?.message) return error.message;
  return 'An unexpected error occurred.';
};

export const interviewService = {
  // Sessions
  listSessions: async (params?: { status?: string; type?: string }): Promise<any> => {
    const qs = new URLSearchParams(params as any);
    return apiClient.get(`/api/interview/sessions/?${qs}`);
  },
  createSession: async (data: any): Promise<any> => apiClient.post('/api/interview/sessions/', data),
  startSession: async (id: string): Promise<any> => apiClient.post(`/api/interview/sessions/${id}/start/`),
  completeSession: async (sessionId: string): Promise<InterviewSession> => apiClient.post<InterviewSession>(`/api/interview/sessions/${sessionId}/complete/`),
  getNextQuestion: async (id: string): Promise<any> => apiClient.get(`/api/interview/sessions/${id}/next_question/`),

  // Responses
  submitResponse: async (id: string, data: any): Promise<any> => apiClient.post(`/api/interview/responses/${id}/`, data, {
    headers: data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  }),
  getUpcomingSchedules: async (days = 7): Promise<any> => apiClient.get(`/api/interview/schedules/upcoming/?days=${days}`),

  getFeaturedTips: async (): Promise<any> => apiClient.get('/api/interview/tips/featured/'),

  getStats: async (): Promise<any> => apiClient.get('/api/interview/stats/'),
  getConfidenceMetrics: async (): Promise<any> => apiClient.get('/api/interview/confidence-metrics/'),

  // Rounds
  getRoundDetail: async (roundId: string): Promise<InterviewRoundDetail> => apiClient.get(`/api/interview/rounds/${roundId}/`),
  submitRoundAnswers: async (roundId: string, data: InterviewAnswerSubmission): Promise<InterviewRoundSubmitResponse> => apiClient.post(`/api/interview/rounds/${roundId}/submit/`, data),
  getRoundFeedback: async (roundId: string): Promise<InterviewRoundFeedback> => apiClient.get(`/api/interview/rounds/${roundId}/feedback/`),
};
