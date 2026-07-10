import apiClient from '@/lib/axios';
import type { Profile } from '@/types/api.types';


// ============================================
// Profile Service Implementation (Aligned to Backend Spec)
// ============================================
export const profileService = {
  // Profile endpoints
  getProfile: async (): Promise<Profile> => apiClient.get('/api/profile/'),
  updateProfile: async (data: any): Promise<Profile> => apiClient.put('/api/profile/', data),
  parseResumeForOnboarding: async (file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/api/profile/parse-resume/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadProfilePicture: async (file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('picture', file);
    return apiClient.post('/api/profile/picture/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getProfileCompleteness: async (): Promise<any> => apiClient.get('/api/profile/completeness/'),

  // Onboarding aliases
  addEducation: async (data: {
    degree?: string;
    institution?: string;
    field_of_study?: string;
    start_year?: number | null;
    end_year?: number | null;
    grade?: string;
  }): Promise<any> => {
    return apiClient.post('/api/profile/education/', {
      institution_name: data.institution || '',
      degree_type: 'bachelor',
      degree_name: data.degree || '',
      field_of_study: data.field_of_study || '',
      start_date: data.start_year ? `${data.start_year}-01-01` : null,
      end_date: data.end_year ? `${data.end_year}-01-01` : null,
      is_current: !data.end_year,
      gpa: data.grade && !isNaN(Number(data.grade)) ? Number(data.grade) : null,
    });
  },

  addExperience: async (data: {
    company?: string;
    position?: string;
    location?: string;
    start_date?: string | null;
    end_date?: string | null;
    is_current?: boolean;
    description?: string;
  }): Promise<any> => {
    return apiClient.post('/api/profile/experience/', {
      company_name: data.company || '',
      job_title: data.position || '',
      location: data.location || '',
      start_date: data.start_date,
      end_date: data.end_date,
      is_current: !!data.is_current,
      description: data.description || '',
      employment_type: 'full_time',
    });
  },

  // CRUD endpoints
  education: {
    create: async (data: any): Promise<any> => apiClient.post('/api/profile/education/', data),
    update: async (id: string, data: any): Promise<any> => apiClient.put(`/api/profile/education/${id}/`, data),
    delete: async (id: string): Promise<any> => apiClient.delete(`/api/profile/education/${id}/`),
  },
  experience: {
    create: async (data: any): Promise<any> => apiClient.post('/api/profile/experience/', data),
    update: async (id: string, data: any): Promise<any> => apiClient.put(`/api/profile/experience/${id}/`, data),
    delete: async (id: string): Promise<any> => apiClient.delete(`/api/profile/experience/${id}/`),
  },
  certifications: {
    create: async (data: any): Promise<any> => apiClient.post('/api/profile/certifications/', data),
    delete: async (id: string): Promise<any> => apiClient.delete(`/api/profile/certifications/${id}/`),
  },
  projects: {
    create: async (data: any): Promise<any> => apiClient.post('/api/profile/projects/', data),
    delete: async (id: string): Promise<any> => apiClient.delete(`/api/profile/projects/${id}/`),
  },
  languages: {
    create: async (data: any): Promise<any> => apiClient.post('/api/profile/languages/', data),
    delete: async (id: string): Promise<any> => apiClient.delete(`/api/profile/languages/${id}/`),
  },
  socialLinks: {
    create: async (data: any): Promise<any> => apiClient.post('/api/profile/social-links/', data),
    delete: async (id: string): Promise<any> => apiClient.delete(`/api/profile/social-links/${id}/`),
  },
};
