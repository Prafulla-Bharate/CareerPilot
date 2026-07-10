/**
 * Analytics Service
 * =================
 * API calls for the analytics module. Only includes routes that exist on the backend.
 */

import apiClient from '@/lib/axios';
import type {
  ApiResponse,
  AnalyticsActivity,
  CareerAnalytics,
  LearningAnalytics,
  JobSearchAnalytics,
  InterviewAnalyticsFull,
} from '@/types/api.types';

// ─── Local types for dashboard response ──────────────────────────────────────

export interface MetricsSummary {
  total_page_views: number;
  total_sessions: number;
  total_time_spent_hours: number | string;
  total_jobs_applied: number;
  total_learning_hours: number | string;
  total_practice_sessions: number;
  current_streak: number;
  profile_completeness: number;
}

export interface DashboardAnalytics {
  metrics_summary: MetricsSummary;
  career_analytics: CareerAnalytics | null;
  learning_analytics: LearningAnalytics | null;
  job_search_analytics: JobSearchAnalytics | null;
  interview_analytics: InterviewAnalyticsFull | null;
  recent_activities: AnalyticsActivity[];
}

export interface LogActivityPayload {
  activity_type: string;
  description?: string;
  resource_type?: string;
  resource_id?: string;
  resource_name?: string;
  metadata?: Record<string, unknown>;
}

// ─── Service ─────────────────────────────────────────────────────────────────

function handleApiError(error: unknown): string {
  if (error && typeof error === 'object') {
    const e = error as { response?: { data?: { error?: { message?: string } } }; message?: string };
    if (e?.response?.data?.error?.message) return e.response.data.error.message;
    if (e?.message) return e.message;
  }
  return 'An unexpected error occurred.';
}

export const analyticsService = {

  // ─── Dashboard ──────────────────────────────────────────────────────────────

  getDashboard: async (): Promise<ApiResponse<DashboardAnalytics>> => {
    try {
      return await apiClient.get('/api/analytics/dashboard/');
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  // ─── Activity Logging ───────────────────────────────────────────────────────

  logActivity: async (data: LogActivityPayload): Promise<ApiResponse<AnalyticsActivity>> => {
    try {
      return await apiClient.post('/api/analytics/log/', data);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  // ─── Career Analytics ───────────────────────────────────────────────────────

  getCareerAnalytics: async (career_path?: string): Promise<ApiResponse<CareerAnalytics>> => {
    try {
      const params = career_path ? `?career_path=${encodeURIComponent(career_path)}` : '';
      return await apiClient.get(`/api/analytics/career/${params}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  // ─── Learning Analytics ─────────────────────────────────────────────────────

  getLearningAnalytics: async (): Promise<ApiResponse<LearningAnalytics>> => {
    try {
      return await apiClient.get('/api/analytics/learning/');
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  // ─── Job Search Analytics ───────────────────────────────────────────────────

  getJobSearchAnalytics: async (): Promise<ApiResponse<JobSearchAnalytics>> => {
    try {
      return await apiClient.get('/api/analytics/job-search/');
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  // ─── Interview Analytics ────────────────────────────────────────────────────

  getInterviewAnalytics: async (): Promise<ApiResponse<InterviewAnalyticsFull>> => {
    try {
      return await apiClient.get('/api/analytics/interview/');
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
