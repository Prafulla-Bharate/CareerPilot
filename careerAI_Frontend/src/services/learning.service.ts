import apiClient from '@/lib/axios';

/**
 * Learning Service
 * ================
 * All API calls for the learning section.  Methods are thin wrappers around
 * apiClient so that views/hooks don't need to know URL shapes.
 */
export const learningService = {
  // ── Enrollments ─────────────────────────────────────────────────────────

  listEnrollments: () => apiClient.get('/api/learning/enrollments/'),
  getEnrollment: (id: string) => apiClient.get(`/api/learning/enrollments/${id}/`),

  // ── Dashboard & Stats ───────────────────────────────────────────────────

  getDashboard: () => apiClient.get('/api/learning/dashboard/'),
  getStats: () => apiClient.get('/api/learning/stats/'),
  getComprehensiveStats: () => apiClient.get('/api/learning/stats/comprehensive/'),

  // ── Path Generation ─────────────────────────────────────────────────────

  /**
   * Generate a fully personalized learning path.
   * One LLM call per user — on the server with full context enrichment.
   */
  generatePersonalizedPath: (data: {
    target_career_id?: string;
    /** Free-text career name from Gemini prediction — used when no DB UUID is available */
    target_career_title?: string;
    target_skills?: string[];
    current_skills?: string[];
    preferred_difficulty?: string;
    weekly_hours?: number;
    learning_style?: string;
    timeline_weeks?: number;
  }) => apiClient.post('/api/learning/generate/', data),

  // ── Phase Detail (enriched: resources + YouTube + external links + certs + capstone)
  getPhaseDetail: (phaseId: string, options?: { refresh?: boolean }) => {
    const query = options?.refresh ? '?refresh=true' : '';
    return apiClient.get(`/api/learning/phases/${phaseId}/detail/${query}`);
  },
  startRetentionQuiz: (phaseId: string) =>
    apiClient.post(`/api/learning/phases/${phaseId}/retention-quiz/start/`, {}),
  submitRetentionQuiz: (
    phaseId: string,
    payload: { attempt_id: string; answers: Record<string, string> }
  ) => apiClient.post(`/api/learning/phases/${phaseId}/retention-quiz/submit/`, payload),
  // ── Resource Progress ───────────────────────────────────────────────────

  updateResourceProgress: (resourceId: string, data: any) =>
    apiClient.post(`/api/learning/resources/${resourceId}/progress/`, data),

  // ── Bookmarks ───────────────────────────────────────────────────────────

  getBookmarks: () => apiClient.get('/api/learning/bookmarks/'),

  // ── Checkpoints ─────────────────────────────────────────────────────────

  /**
   * Submit checkpoint answers.
   * Returns 200/201.  Adaptive analysis is dispatched async — frontend
   * listens for `adaptive_content_ready` WebSocket event.
   */
  submitCheckpointAnswers: (checkpointId: string, answers: Record<string, string>) =>
    apiClient.post(`/api/learning/checkpoints/${checkpointId}/submit/`, { answers }),

  // ── Recommendations ─────────────────────────────────────────────────────

  getRecommendations: (limit?: number) => {
    const params = limit ? `?limit=${limit}` : '';
    return apiClient.get(`/api/learning/recommendations/${params}`);
  },

  // ── Adaptive Content — Phase Injections ─────────────────────────────────

  /**
   * Fetch all adaptive injections for an enrollment.
   * Poll or rely on `adaptive_content_ready` WebSocket event.
   */
  getPendingInjections: (enrollmentId: string) =>
    apiClient.get(`/api/learning/enrollments/${enrollmentId}/injections/`),

  /**
   * Mark an injection complete (with optional quiz answers).
   */
  completeInjection: (injectionId: string, quizAnswers?: Record<string, string>) =>
    apiClient.post(`/api/learning/injections/${injectionId}/complete/`, {
      quiz_answers: quizAnswers ?? {},
    }),

  // ── Projects ────────────────────────────────────────────────────────────

  submitProject: (data: {
    title: string;
    description: string;
    project_url: string;
    live_demo_url?: string;
    phase_id?: string;
    enrollment_id?: string;
    technologies?: string[];
    skills_demonstrated?: string[];
  }) => apiClient.post('/api/learning/projects/submit/', data),

  getUserProjects: (statusFilter?: string) => {
    const params = statusFilter ? `?status=${statusFilter}` : '';
    return apiClient.get(`/api/learning/projects/${params}`);
  },

  // ── Certificates ────────────────────────────────────────────────────────

  submitCertificate: (data: {
    course_name: string;
    platform: string;
    certificate_url?: string;
    certificate_image?: string;
    completion_date?: string;
    certificate_id?: string;
    skills_covered?: string[];
    resource_id?: string;
    enrollment_id?: string;
  }) => apiClient.post('/api/learning/certificates/submit/', data),

  getUserCertificates: (statusFilter?: string) => {
    const params = statusFilter ? `?status=${statusFilter}` : '';
    return apiClient.get(`/api/learning/certificates/${params}`);
  },

  // ── Skill Refreshers ─────────────────────────────────────────────────────

  getPendingRefreshers: () => apiClient.get('/api/learning/refreshers/'),

  // ── Streak ───────────────────────────────────────────────────────────────

  getUserStreak: () => apiClient.get('/api/learning/streak/'),

  // ── Error helper ────────────────────────────────────────────────────────

  handleApiError: (error: any): string => {
    if (error?.response?.data?.error?.message) return error.response.data.error.message;
    if (error?.response?.data?.detail) return error.response.data.detail;
    if (error?.message) return error.message;
    return 'An unexpected error occurred.';
  },
};

