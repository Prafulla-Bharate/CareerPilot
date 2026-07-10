// Career Dashboard
export interface CareerDashboard {
  latest_prediction: CareerPrediction | null;
  active_goals: CareerGoal[];
  bookmarks_count: number;
  recommended_careers: CareerPathSummary[];
  trending_skills: string[];
  featured_trends: CareerTrend[];
}

// Career Goal
export interface CareerGoal {
  id: string;
  user: string;
  title: string;
  description: string;
  progress: number;
  milestones: string[];
  completed: boolean;
  created_at: string;
  updated_at: string;
}

// Career Bookmark
export interface CareerBookmark {
  id: string;
  user: string;
  career_id: string;
  created_at: string;
}

// Career Comparison
export interface CareerComparison {
  id: string;
  user: string;
  compared_careers: CareerPathSummary[];
  result: string;
  created_at: string;
}

// Career Feedback
export interface CareerPredictionFeedback {
  id: string;
  prediction_id: string;
  user: string;
  rating: number;
  feedback: string;
  created_at: string;
}

// Career Path Summary
export interface CareerPathSummary {
  id: string;
  title: string;
  industry: string;
  category: string;
  level: string;
  description: string;
}

// Career Progression
export interface CareerProgression {
  entry_roles: string[];
  mid_roles: string[];
  senior_roles: string[];
  time_to_senior: string;
}

// Career Trend
export interface CareerTrend {
  id: string;
  name: string;          // backend returns 'name', not 'title'
  trend_type: string;
  industry: string;
  is_featured: boolean;
  description: string;
  data_date?: string;
  created_at: string;
}

// Industry
export interface CareerIndustry {
  id: string;
  name: string;
}

// Category
export interface CareerCategory {
  id: string;
  name: string;
}

// Skill Gap Analysis
export interface SkillGapAnalysis {
  current_skills: string[];
  required_skills: string[];
  missing_skills: string[];
  skill_match_percentage: number;
}
// =============================
// Analytics API Types (Full)
// =============================

export interface DashboardOverview {
  applications: number;
  interviews: number;
  offers: number;
  profile_completion: number;
  learning_progress: number;
  job_matches: number;
  last_active: string;
  generated_at: string;
}

export interface AnalyticsActivity {
  id: string;
  user_id?: string;
  activity_type: string;
  description?: string;
  resource_type?: string;
  resource_id?: string;
  resource_name?: string;
  path?: string;
  device_type?: string;
  browser?: string;
  metadata?: Record<string, unknown>;
  created_at?: string;
  // legacy
  timestamp?: string;
}

export interface AnalyticsMetric {
  id: string;
  user_id?: string;
  metric_name: string;
  value: number;
  timestamp: string;
}

/** Matches UserMetricsSerializer (daily metrics rows from /api/analytics/metrics/) */
export interface UserMetricsData {
  id: string;
  date: string;
  page_views: number;
  sessions: number;
  time_spent_minutes: number;
  jobs_viewed: number;
  jobs_saved: number;
  jobs_applied: number;
  learning_time_minutes: number;
  resources_completed: number;
  checkpoints_passed: number;
  practice_sessions: number;
  questions_answered: number;
  average_score: number | string | null;
  resume_views: number;
  resume_downloads: number;
  profile_completeness: number;
}

export interface PlatformMetric {
  id: string;
  metric_name: string;
  value: number;
  timestamp: string;
}

export interface AnalyticsEvent {
  id: string;
  user_id: string;
  event_name: string;
  properties: Record<string, any>;
  page_url: string;
  session_id: string;
  timestamp: string;
}

export interface AnalyticsSummary {
  metrics: Record<string, number>;
  activities: AnalyticsActivity[];
  dashboard: DashboardOverview;
}

export interface CareerAnalytics {
  career_path?: string;
  total_skills?: number;
  acquired_skills?: number;
  in_progress_skills?: number;
  missing_skills?: string[];
  strong_skills?: string[];
  skills_progress?: number | string;
  experience_progress?: number | string;
  education_progress?: number | string;
  overall_progress?: number | string;
  next_steps?: { type: string; title: string; description: string; priority: string }[];
  progress_history?: { date: string; overall: number; skills: number }[];
  updated_at?: string;
  // legacy fallback fields
  metrics?: Record<string, number>;
  progress?: number;
  last_updated?: string;
}

export interface LearningAnalytics {
  total_learning_time_hours?: number | string;
  total_resources_completed?: number;
  completion_rate?: number | string;
  current_streak_days?: number;
  longest_streak_days?: number;
  last_activity_date?: string | null;
  category_progress?: Record<string, number>;
  updated_at?: string;
  // legacy fallback fields
  learning_path?: string;
  metrics?: Record<string, number>;
  progress?: number;
  last_updated?: string;
}

export interface JobSearchAnalytics {
  total_applications?: number;
  applications_this_month?: number;
  applications_this_week?: number;
  pending_applications?: number;
  reviewed_applications?: number;
  interviews_scheduled?: number;
  offers_received?: number;
  rejections?: number;
  response_rate?: number | string;
  interview_rate?: number | string;
  offer_rate?: number | string;
  total_jobs_viewed?: number;
  total_jobs_saved?: number;
  updated_at?: string;
  // legacy fallback fields
  metrics?: Record<string, number>;
  searches?: number;
  applications?: number;
  interviews?: number;
  last_updated?: string;
}

export interface InterviewAnalyticsFull {
  total_practice_sessions?: number;
  total_practice_time_hours?: number | string;
  total_questions_answered?: number;
  average_score?: number | string | null;
  best_score?: number | string | null;
  scores_by_type?: Record<string, number>;
  strongest_areas?: string[];
  weakest_areas?: string[];
  total_real_interviews?: number;
  pass_rate?: number | string | null;
  updated_at?: string;
  // legacy fallback fields
  metrics?: Record<string, number>;
  interviews?: number;
  offers?: number;
  last_updated?: string;
}

export interface AdminDashboardAnalytics {
  users: number;
  jobs: number;
  companies: number;
  activities: number;
  metrics: Record<string, number>;
  last_updated: string;
}

export interface AnalyticsExportData {
  type: string;
  format: string;
  data: any;
}

export interface ApplicationAnalytics {
  date: string;
  count: number;
}

export interface InterviewAnalytics {
  date: string;
  count: number;
}

export interface OfferAnalytics {
  date: string;
  count: number;
}

export interface LearningProgressAnalytics {
  date: string;
  progress: number;
}

export interface SkillAnalytics {
  skills_acquired: string[];
  skills_in_progress: string[];
  skill_gaps_remaining: string[];
}

export interface JobMatchAnalytics {
  date: string;
  matches: number;
}

export interface WidgetAnalytics {
  [key: string]: number;
}

export interface AnalyticsTrends {
  application_trend: ApplicationAnalytics[];
  interview_trend: InterviewAnalytics[];
  learning_curve: LearningProgressAnalytics[];
}

export interface AnalyticsExport {
  export_url: string;
}
// ============================================
// Interview Management Types (Full Coverage)
// ============================================

export type InterviewMode = 'online' | 'onsite';
export type InterviewStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'missed' | 'pending' | 'submitted' | 'in_review';
export type InterviewRoundType = 'technical' | 'hr' | 'managerial' | 'behavioral' | 'coding' | 'mcq';
export type InterviewRoundStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'missed' | 'submitted' | 'in_review';

export interface InterviewScheduleRequest {
  job_id: string;
  preferred_dates: string[];
  mode: InterviewMode;
  additional_notes?: string;
}

export interface InterviewRound {
  round_id: string;
  type: InterviewRoundType;
  status: InterviewRoundStatus;
  score?: number;
  feedback?: string;
  scheduled_date?: string;
  instructions?: string;
}

export interface InterviewEvent {
  interview_id: string;
  job_title: string;
  scheduled_date: string;
  status: InterviewStatus;
  rounds: InterviewRound[];
}

export interface InterviewScheduleResponse {
  interview_id: string;
  status: InterviewStatus;
  scheduled_date: string;
  mode: InterviewMode;
  rounds: InterviewRound[];
}

export interface InterviewRoundQuestion {
  question_id: string;
  type: 'coding' | 'mcq' | 'text';
  prompt: string;
  language?: string[];
  options?: string[];
  max_score: number;
}

export interface InterviewRoundDetail {
  round_id: string;
  type: InterviewRoundType;
  instructions: string;
  questions: InterviewRoundQuestion[];
  status: InterviewRoundStatus;
}

export interface InterviewAnswerSubmission {
  answers: Array<{
    question_id: string;
    answer: string;
    language?: string;
  }>;
}

export interface InterviewRoundSubmitResponse {
  round_id: string;
  status: InterviewRoundStatus;
  auto_score?: number;
  feedback?: string;
  next_round_unlocked?: boolean;
}

export interface InterviewRoundFeedback {
  round_id: string;
  score: number;
  feedback: string;
  next_round?: {
    round_id: string;
    type: InterviewRoundType;
    scheduled_date: string;
  };
}

export interface InterviewWebSocketEvent {
  type: 'interview_update' | 'reminder' | 'notification';
  payload: {
    interview_id: string;
    round_id?: string;
    status?: InterviewStatus | InterviewRoundStatus;
    message?: string;
  };
}

export interface InterviewRescheduleRequest {
  preferred_dates: string[];
  reason?: string;
}

export interface InterviewCancelRequest {
  reason?: string;
}
// ============================================
// Profile Types
// ============================================

export interface Profile {
  id: string;
  user: string;
  name: string;
  email: string;
  profile_picture?: string;
  bio?: string;
  skills: string[];
  interests?: string[];
  career_goal?: string;
  target_roles?: string[];
  preferred_locations?: string[];
  education?: Education[];
  experience?: Experience[];
  created_at: string;
  updated_at: string;
}
import type { Experience } from './experience.types';
// ============================================
// API Response Types
// ============================================

/**
 * Standard backend response wrapper
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message?: string;
  timestamp?: string;
  request_id?: string;
}

/**
 * Standard backend error response
 */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
  timestamp?: string;
  request_id?: string;
}

/**
 * Paginated response from backend
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    next: string | null;
    previous: string | null;
    page_size: number;
  };
}

export interface ApiError {
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
  status: number;
}

// ============================================
// User & Auth Types
// ============================================

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  /** @deprecated Use full_name or first_name + last_name */
  name?: string;
  phone?: string;
  location?: string;
  bio?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  experience_level?: string;
  is_verified?: boolean;
  is_profile_complete?: boolean;
  profile_picture?: string;
  created_at: string;
  updated_at: string;
}

export interface Education {
  id?: string;
  degree: string;
    resume: string;
    created_at: string;
  start_date: string;
  end_date?: string;
  is_current: boolean;
  grade?: string;
  description?: string;
}
// Experience interface is defined below if needed
// ============================================
// Resume Types
// ============================================

export interface Resume {
  id: string;
  user: string;
  file_name: string;
  file_url: string;
  file_size: number;
  version: number;
  ats_score: number | null;
  parsed_data: ResumeData | null;
  analysis: ResumeAnalysis | null;
  is_primary: boolean;
  parsing_method: 'nlp_pattern'; // LLM-Free NLP pattern matching
  created_at: string;
  updated_at: string;
}

export interface ResumeVersion {
  id: string;
  resume: string;
  version: number;
  file_url: string;
  created_at: string;
}

export interface ResumeUploadRequest {
  file: File;
  title: string;
  is_primary?: boolean;
}

export interface ResumeUploadResponse {
  id: string;
  file_name: string;
  file_url: string;
  is_primary: boolean;
  parsed_data: ResumeData;
  created_at: string;
}

export interface ResumeSetPrimaryResponse {
  detail: string;
}

export interface ResumeDownloadResponse {
  file: Blob;
}

export interface ResumeParsedDataResponse {
  parsed_data: ResumeData;
}

export interface ResumeExtractedInfoResponse {
  name: string;
  email: string;
  skills: string[];
  experience: Experience[];
  [key: string]: any;
}

export interface ResumeFeedbackRequest {
  feedback: string;
}

export interface ResumeFeedbackResponse {
  detail: string;
}

export interface ResumeReanalyzeRequest {
  force_ai?: boolean;
}

export interface ResumeReanalyzeResponse {
  detail: string;
  parsed_data: ResumeData;
}

export interface ResumeEditDataRequest {
  [key: string]: any;
}

export interface ResumeEditDataResponse {
  detail: string;
  parsed_data: ResumeData;
}

export interface ResumeAnalysisRequest {
  analysis_type: string;
  job_id?: string;
  force_refresh?: boolean;
}

export interface ResumeAnalysisResponse {
  ats_score: number;
  format_score: number;
  keyword_score: number;
  readability_score: number;
  issues: string[];
  recommendations: string[];
  sections_analysis?: Record<string, { score: number; feedback: string }>;
  keywords?: { found?: string[]; missing?: string[] };
  suggestions?: string[];
  strengths?: string[];
  improvements?: string[];
  career_suggestions?: string[];
}

export interface ResumeATSCheckResponse {
  overall_score: number;
  format_score: number;
  keyword_score: number;
  readability_score: number;
  issues: string[];
  recommendations: string[];
}

export interface ResumeCompareRequest {
  resume_1_id: string;
  resume_2_id: string;
}

export interface ResumeCompareResponse {
  comparison: Record<string, any>;
}

export interface ResumeTemplate {
  id: string;
  name: string;
  category: string;
  premium: boolean;
  preview_url: string;
}

export interface ResumeTemplatePreviewResponse {
  preview: string; // image or HTML
}

export interface ResumeGeneratedRequest {
  source_resume_id: string;
  template_id: string;
  target_job_title: string;
  target_company: string;
  target_job_description: string;
  settings?: Record<string, any>;
}

export interface ResumeGenerated {
  id: string;
  source_resume: string;
  template: string;
  file_url: string;
  html?: string;
  created_at: string;
}

export interface ResumeGeneratedDownloadResponse {
  file: Blob;
}

export interface ResumeGeneratedHtmlResponse {
  html: string;
  data: Record<string, any>;
}

export interface ResumeData {
  contact_info: {
    name: string;
    email: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
  };
  summary?: string;
  education: Education[];
  experience: Experience[];
  skills: string[];
  certifications?: string[];
  languages?: string[];
  projects?: Array<{
    name: string;
    description: string;
    technologies: string[];
    url?: string;
  }>;
  // NLP parsing metadata
  parsing_confidence: number; // 0-1 confidence score
  extracted_keywords: string[];
}

export interface ResumeAnalysis {
  ats_score: number;
  sections_analysis: {
    summary: { score: number; feedback: string };
    experience: { score: number; feedback: string };
    skills: { score: number; feedback: string };
    education: { score: number; feedback: string };
  };
  keywords: {
    found: string[];
    missing: string[];
  };
  suggestions: string[];
  strengths: string[];
  improvements: string[];
  formatting_issues: string[];
  career_suggestions: string[];
}

// ============================================
// Career Prediction Types
// ============================================

export interface CareerPrediction {
  id: string;
  user: string;
  predicted_career: string;
  match_score: number;
  reasoning: string;
  skills_matched: string[];
  skills_to_develop: string[];
  market_demand: string;
  salary_range: string;
  growth_potential: string;
  trends: {
    current: string;
    future: string;
    technologies: string[];
  };
  is_accepted: boolean | null;
  feedback?: string;
  created_at: string;
}

// ============================================
// Learning Path Types
// ============================================

export interface LearningPath {
  id: string;
  user: string;
  title: string;
  description: string;
  career_goal: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimated_duration: string;
  skills_to_learn: string[];
  is_active: boolean;
  progress: number;
  phases: LearningPhase[];
  created_at: string;
  updated_at: string;
}

export interface LearningEnrollment {
  id: string;
  user: string;
  path: string;
  enrolled_at: string;
  completed_at?: string;
  status: 'active' | 'completed' | 'withdrawn';
}

export interface LearningResourceProgress {
  id: string;
  resource: string;
  user: string;
  status: 'not_started' | 'in_progress' | 'completed';
  notes?: string;
  updated_at: string;
}

export interface LearningBookmark {
  id: string;
  user: string;
  resource: string;
  created_at: string;
}

export interface CheckpointAttempt {
  id: string;
  checkpoint: string;
  user: string;
  answers: Record<string, string>;
  score: number;
  passed: boolean;
  attempt_number: number;
  created_at: string;
}

export interface Recommendation {
  id: string;
  user: string;
  resource: string;
  reason: string;
  created_at: string;
  dismissed: boolean;
}

export interface YouTubeTutorial {
  id: string;
  video_id: string;
  title: string;
  description: string;
  url: string;
  channel: string;
  duration: string;
  published_at: string;
  thumbnail_url: string;
  skill?: string;
  ai_recommendation?: boolean;
}

export interface LearningDashboard {
  active_enrollments: number;
  completed_count: number;
  skills_learned: string[];
  recommendations: Recommendation[];
  recent_activity: string[];
}

export interface LearningStats {
  total_enrollments: number;
  completed_paths: number;
  skills_learned: string[];
  hours_spent: number;
  modules_completed: number;
}

export interface LearningPhase {
  id: string;
  path_id: string;
  title: string;
  description: string;
  phase_order: number;
  skills_covered: string[];
  estimated_hours: number;
  status: 'locked' | 'available' | 'in_progress' | 'completed' | 'needs_review';
  started_at?: string;
  completed_at?: string;
  resources: LearningResource[];
  checkpoint?: KnowledgeCheckpoint;
}

export interface LearningResource {
  id: string;
  phase_id: string;
  title: string;
  description: string;
  resource_type: 'video' | 'article' | 'course' | 'project' | 'exercise' | 'book';
  url?: string;
  provider?: string;
  duration?: string;
  is_completed: boolean;
  resource_order: number;
  validation_required: boolean;
  validation_status?: 'pending' | 'approved' | 'rejected';
}

export interface KnowledgeCheckpoint {
  id: string;
  phase_id: string;
  title: string;
  description: string;
  passing_score: number;
  max_attempts: number;
  questions: CheckpointQuestion[];
}

export interface CheckpointQuestion {
  id: string;
  checkpoint_id: string;
  question: string;
  options: Array<{ text: string; is_correct: boolean }>;
  explanation: string;
  skill_tested: string;
  difficulty: 'easy' | 'medium' | 'hard';
  question_order: number;
}

export interface SkillMastery {
  id: string;
  user: string;
  skill_name: string;
  mastery_level: number;
  last_assessed_at: string;
  assessments_count: number;
}

// ============================================
// Interview Types
// ============================================

export interface InterviewSession {
  id: string;
  user: string;
  session_type: 'technical' | 'behavioral' | 'hr' | 'mixed';
  career_specific: boolean;
  target_career?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  status: 'pending' | 'in_progress' | 'completed';
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
  feedback: InterviewFeedback[];
  overall_score?: number;
  overall_feedback?: string;
  duration_seconds?: number;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface InterviewDashboard {
  upcoming_interviews: InterviewSchedule[];
  recent_sessions: InterviewSession[];
  practice_stats: InterviewStats;
  recommended_questions: InterviewQuestion[];
  tips: InterviewTip[];
}

export interface InterviewStats {
  total_sessions: number;
  completed_sessions: number;
  avg_score: number;
  strengths: string[];
  improvements: string[];
}

export interface InterviewPreferences {
  id: string;
  user: string;
  preferred_difficulty: 'easy' | 'medium' | 'hard';
  preferred_categories: string[];
  time_limit_minutes?: number;
  updated_at: string;
}

export interface InterviewResponse {
  id: string;
  session: string;
  question: string;
  answer: string;
  duration_seconds: number;
  is_flagged: boolean;
  created_at: string;
  updated_at: string;
}

export interface InterviewSchedule {
  id: string;
  user: string;
  title: string;
  scheduled_at: string;
  company?: string;
  status: InterviewStatus;
  created_at: string;
  updated_at: string;
}

export interface InterviewTip {
  id: string;
  category: string;
  type: string;
  content: string;
  featured: boolean;
  created_at: string;
}

export interface InterviewCodeExecution {
  stdout: string;
  stderr: string;
  status: string;
  execution_time: number;
  memory_usage: number;
}

export interface InterviewCodeChallenge {
  id: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string;
  language: string;
  test_cases: TestCase[];
}

export interface TestCase {
  input: string;
  expected_output: string;
  is_sample: boolean;
}

export interface InterviewCodeReview {
  id: string;
  code: string;
  language: string;
  context: string;
  feedback: string;
  suggestions: string[];
  created_at: string;
}

export interface InterviewQuestion {
  id: string;
  question: string;
  category: 'technical' | 'behavioral' | 'situational' | 'hr';
  difficulty: 'easy' | 'medium' | 'hard';
  expected_points: string[];
  time_limit_seconds?: number;
}

export interface InterviewAnswer {
  question_id: string;
  answer_text: string;
  answer_audio_url?: string;
  time_taken_seconds: number;
}

export interface InterviewFeedback {
  question_id: string;
  score: number;
  rating: 'excellent' | 'good' | 'average' | 'needs_improvement';
  feedback: string;
  strengths: string[];
  improvements: string[];
  communication_score: number;
  confidence_score: number;
  // Rubric-based evaluation scores (LLM-Free)
  criteria_scores: {
    relevance: number;         // 0-100: How relevant the answer is
    completeness: number;      // 0-100: How complete the answer is
    clarity: number;           // 0-100: How clear the answer is
    structure: number;         // 0-100: STAR/structure usage
    examples: number;          // 0-100: Quality of examples provided
  };
  keyword_matches: string[];   // Keywords matched from expected points
  evaluation_method: 'rubric_based';
}

// ============================================
// Job Types
// ============================================

export interface Job {
  id: string;
  title: string;
  company: string;
  company_logo?: string;
  location: string;
  job_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  work_mode: 'remote' | 'hybrid' | 'onsite';
  salary_min?: number;
  salary_max?: number;
  salary_currency: string;
  description: string;
  requirements: string[];
  skills_required: string[];
  experience_level: 'entry' | 'mid' | 'senior' | 'lead';
  posted_date: string;
  source_url?: string;
  source: string;
  match_score?: number;
  matched_skills?: string[];
  missing_skills?: string[];
  is_saved: boolean;
  is_applied: boolean;
  matching_method?: 'ml_tfidf_cosine'; // LLM-Free ML matching
  created_at: string;
}

export interface JobApplication {
  id: string;
  user: string;
  job?: Job;
  external_job_url?: string;
  company: string;
  position: string;
  status: 'applied' | 'viewed' | 'interviewing' | 'offered' | 'rejected' | 'accepted' | 'withdrawn';
  applied_date: string;
  response_date?: string;
  interview_date?: string;
  notes?: string;
  match_score?: number;
  resume_used?: string;
  created_at: string;
  updated_at: string;
}

// ============================================
// Analytics Types
// ============================================

export interface DashboardStats {
  profile_strength: number;
  resume_score: number;
  interview_avg_score: number;
  learning_progress: number;
  jobs_applied: number;
  current_streak: number;
  career_xp: number;
  career_level: string;
}

export interface ActivityLog {
  id: string;
  user: string;
  activity_date: string;
  activity_type: string;
  activity_details: Record<string, any>;
  duration_minutes: number;
  created_at: string;
}

export interface UserStreak {
  id: string;
  user: string;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string;
  total_active_days: number;
  created_at: string;
  updated_at: string;
}

export interface Badge {
  id: string;
  user: string;
  badge_type: string;
  badge_name: string;
  badge_description: string;
  badge_icon: string;
  earned_at: string;
}

// ============================================
// Request Types
// ============================================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
}

export interface ProfileUpdateRequest {
  phone?: string;
  date_of_birth?: string;
  city?: string;
// (Removed malformed/duplicate type block here)
  certifications?: Certification[];
  projects?: Project[];
  languages?: Language[];
  social_links?: SocialLink[];
  page_size?: number;
}
// ================= Profile Related Types (Backend-aligned) =================

export interface Certification {
  id?: string;
  name: string;
  issuing_organization?: string;
  credential_id?: string;
  credential_url?: string;
  issue_date?: string;
  expiry_date?: string;
  does_not_expire?: boolean;
  description?: string;
  related_skill_ids?: string[];
  is_verified?: boolean;
  verified_at?: string;
  document?: string;
  is_expired?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Project {
  id?: string;
  title: string;
  description?: string;
  short_description?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  project_url?: string;
  repository_url?: string;
  technologies?: string[];
  related_skill_ids?: string[];
  related_experience?: string;
  achievements?: string[];
  images?: string[];
  is_featured?: boolean;
  is_public?: boolean;
  view_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Language {
  id?: string;
  language_code: string;
  language_name: string;
  proficiency?: string;
  is_native?: boolean;
  is_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SocialLink {
  id?: string;
  platform: string;
  url: string;
  username?: string;
  is_primary?: boolean;
  is_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface LearningPathGenerateRequest {
  career_goal: string;
  current_skills: string[];
  experience_level: 'beginner' | 'intermediate' | 'advanced';
  target_role?: string;
  time_commitment_hours_per_week?: number;
}
