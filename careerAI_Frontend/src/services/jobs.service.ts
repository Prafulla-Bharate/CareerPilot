import apiClient from '@/lib/axios';

/**
 * Jobs Service
 * LLM-Free: Uses ML-based TF-IDF + Cosine Similarity for job matching
 */
export const jobsService = {
  // Saved Jobs
  saveJob: async (job_id: string, notes?: string): Promise<any> => apiClient.post('/api/jobs/saved/', { job_id, notes }),
  unsaveJob: async (id: string): Promise<any> => apiClient.delete(`/api/jobs/saved/${id}/`),
  getSavedJobs: async (): Promise<any> => apiClient.get('/api/jobs/saved/'),

  // Applications
  getApplications: async (params?: Record<string, any>): Promise<any> => apiClient.get('/api/jobs/applications/', { params }),
  trackExternalApplication: async (data: { company: string; position: string; external_url?: string; status?: string; match_score?: number; notes?: string }): Promise<any> =>
    apiClient.post('/api/jobs/applications/track/', data),
  updateApplication: async (id: string, data: Record<string, any>): Promise<any> => apiClient.patch(`/api/jobs/applications/${id}/`, data),
  deleteApplication: async (id: string): Promise<any> => apiClient.delete(`/api/jobs/applications/${id}/`),
};
