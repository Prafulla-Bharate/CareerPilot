import apiClient from '@/lib/axios';

export const careerService = {
  /**
   * Get most recent prediction
   * GET /api/career/predictions/latest/
   */
  getLatestPrediction: async () => {
    return apiClient.get('/api/career/predictions/latest/');
  },

  /**
   * Get prediction history
   * GET /api/career/predictions/
   */
  getPredictions: async () => {
    return apiClient.get('/api/career/predictions/');
  },

  /**
   * Generate career predictions based on user profile (uses profile data)
   * POST /api/career/predict/
   */
  generatePredictions: async () => {
    return apiClient.post('/api/career/predict/');
  },

  /**
   * Get detailed career insights for a specific career in a prediction.
   * Passing careerTitle ensures the backend returns data for the right career
   * (primary or one of the alternatives) instead of always using the first.
   * GET /api/career/predictions/{careerId}/insights/?career_title=...
   */
  getCareerInsights: async (careerId: string, careerTitle?: string) => {
    const params = careerTitle ? { career_title: careerTitle } : {};
    return apiClient.get(`/api/career/predictions/${careerId}/insights/`, { params });
  },

  /**
   * Accept career prediction - triggers learning path auto-generation
   * POST /api/career/predictions/{id}/accept/
   */
  acceptPrediction: async (id: string, feedback?: string, acceptedCareerTitle?: string) => {
    return apiClient.post(`/api/career/predictions/${id}/accept/`, {
      feedback,
      accepted_career_title: acceptedCareerTitle ?? '',
    });
  },

  /**
   * Reject career prediction with feedback
   * POST /api/career/predictions/{id}/reject/
   */
  rejectPrediction: async (id: string, feedback?: string) => {
    return apiClient.post(`/api/career/predictions/${id}/reject/`, { feedback });
  },
};
