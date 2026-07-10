import { useState, useEffect, useCallback } from 'react';
import { learningService } from '@/services/learning.service';
import { useToast } from '@/hooks/use-toast';

// ── Type Definitions ────────────────────────────────────────────────────────

export interface LearningResource {
  id: string;
  title: string;
  description: string | null;
  resource_type: string;
  url: string | null;
  search_query?: string;
  /** Always non-empty: url if present, otherwise a platform search URL built from search_query */
  effective_url?: string;
  provider: string | null;
  duration_minutes: number;
  is_free: boolean;
  is_completed: boolean;
  order_in_phase: number;
  // Deep-dive resource extras
  level?: string;
  author?: string;
  chapters_relevant?: string[];
  source?: 'db' | 'deep_dive' | 'injection';
}

export interface CheckpointQuestion {
  id: string;
  question: string;
  topic: string;
  options: { id: string; text: string }[];
}

export interface KnowledgeCheckpoint {
  id: string;
  title: string;
  description: string | null;
  passing_score: number;
  max_attempts: number;
  questions?: CheckpointQuestion[];
}

export interface LearningPhase {
  id: string;
  title: string;
  description: string | null;
  order: number;
  skills_covered: string[];
  topics_covered?: string[];
  estimated_hours: number;
  /** Derived status from enrollment: completed | in_progress | not_started */
  status: string;
  is_completed: boolean;
  difficulty?: string;
  phase_outcome?: string;
  learning_objectives?: string[];
  prerequisite_skills?: string[];
  readiness_checklist?: string[];
  interview_questions?: InterviewQuestion[];
  resources?: LearningResource[];
  checkpoints?: KnowledgeCheckpoint[];
}

export interface LearningPath {
  id: string;
  title: string;
  description: string | null;
  difficulty: string;
  estimated_hours: number;
  skills_covered: string[];
  progress_percentage: number;
  is_ai_generated?: boolean;
  phases?: LearningPhase[];
}

export interface Enrollment {
  id: string;
  learning_path: LearningPath;
  status: string;
  progress_percentage: number;
  completed_phases: string[];
  total_time_spent_minutes: number;
  started_at: string | null;
}

export interface PhaseInjection {
  id: string;
  injection_type: string;
  title: string;
  reason: string;
  weak_concepts: string[];
  injected_resources: unknown[];
  verification_quiz: unknown | null;
  is_completed: boolean;
  priority: number;
  created_at: string;
}

export interface ProjectSubmissionData {
  title: string;
  description: string;
  project_url: string;
  live_demo_url?: string;
  phase_id?: string;
  enrollment_id?: string;
  technologies?: string[];
  skills_demonstrated?: string[];
}

export interface CertificateSubmitData {
  course_name: string;
  platform: string;
  certificate_url?: string;
  certificate_image?: string;
  completion_date?: string;
  certificate_id?: string;
  skills_covered?: string[];
  resource_id?: string;
  enrollment_id?: string;
}

export interface UserStreak {
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
  total_active_days: number;
  streak_history: number[];
}

export interface SkillRefresher {
  id: string;
  skill_name: string;
  questions_without_answers: CheckpointQuestion[];
  status: string;
  expires_at: string;
  mastery_before: number;
  created_at: string;
}

export interface ExternalLink {
  site: string;
  domain: string;
  color: string;
  topic: string;
  url: string;
}

export interface Certification {
  name: string;
  platform: string;
  url: string;
  is_free: boolean;
  relevance: string;
}

export interface InterviewQuestion {
  question: string;
  answer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  category: 'conceptual' | 'coding' | 'system-design' | 'behavioral';
  follow_up?: string;
}

export interface DeepDiveTopic {
  title: string;
  description: string;
  subtopics: string[];
  estimated_hours: number;
  difficulty: string;
  why_important: string;
}

export interface DeepDiveProject {
  title: string;
  difficulty: string;
  description: string;
  deliverables: string[];
  skills_demonstrated: string[];
  estimated_hours: number;
  dataset_or_api: string;
  github_search_query: string;
  real_world_relevance: string;
}

export interface DeepDiveCertification {
  name: string;
  platform: string;
  search_query: string;
  is_free: boolean;
  estimated_cost_usd: number;
  time_to_complete_weeks: number;
  industry_value: string;
  prerequisite: string;
  url?: string;
}

export interface PhaseDeepDive {
  overview: string;
  topics: DeepDiveTopic[];
  projects: DeepDiveProject[];
  certifications: DeepDiveCertification[];
  interview_questions: InterviewQuestion[];
  readiness_checklist: string[];
  common_mistakes: string[];
  real_world_applications: string[];
  next_phase_preview: string;
  is_generating?: boolean;
}

export interface CapstonProject {
  title: string;
  description: string;
  deliverables: string[];
  skills_demonstrated: string[];
  estimated_hours: number;
  difficulty_level?: string;
  github_search_query?: string;
  github_url?: string;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  channel_title: string;
  thumbnail_url: string;
  published_at: string;
  duration_minutes: number;
  view_count: number;
  description?: string;
  _query?: string;
}

export interface PhaseDetail extends LearningPhase {
  path_title: string;
  path_id: string;
  youtube_videos: YouTubeVideo[];
  external_links: ExternalLink[];
  certifications: Certification[];
  capstone_project: CapstonProject;
  deep_dive_resources: LearningResource[];
  deep_dive: PhaseDeepDive;
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useLearningPath() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [activeEnrollment, setActiveEnrollment] = useState<Enrollment | null>(null);
  const [isLoading, setIsLoading] = useState(true); // start true — prevents race condition
  const [isGenerating, setIsGenerating] = useState(false);
  // Track whether the very first fetch has completed.
  // Must be STATE (not a ref) so Learning.tsx re-renders and the
  // autoGeneratePath guard (!hasInitialLoaded) actually un-blocks.
  const [hasInitialLoaded, setHasInitialLoaded] = useState(false);

  // Adaptive state
  const [streak, setStreak] = useState<UserStreak | null>(null);
  const [pendingInjections, setPendingInjections] = useState<PhaseInjection[]>([]);
  const [pendingRefreshers, setPendingRefreshers] = useState<SkillRefresher[]>([]);

  const { toast } = useToast();
  // ── Data Fetching ───────────────────────────────────────────────────────

  const fetchEnrollments = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await learningService.listEnrollments();
      // apiClient returns response.data directly — for paginated endpoints access .results
      const payload = res as { results?: Enrollment[] };
      const data: Enrollment[] = payload?.results ?? (Array.isArray(res) ? (res as Enrollment[]) : []);
      setEnrollments(data);
      // Priority: in_progress > enrolled > paused (anything except completed/dropped)
      const active =
        data.find((e) => e.status === 'in_progress') ??
        data.find((e) => e.status === 'enrolled') ??
        data.find((e) => e.status === 'paused') ??
        data.find((e) => !['completed', 'dropped'].includes(e.status));
      if (active) setActiveEnrollment(active);
    } catch (err) {
      console.error('❌ [enrollments] FETCH ERROR:', err);
    } finally {
      setIsLoading(false);
      setHasInitialLoaded(true);
    }
  }, []);

  const fetchStreak = useCallback(async () => {
    try {
      const res = await learningService.getUserStreak();
      // UserStreakView wraps with { success, data } — unwrap before storing
      const payload = res as { data?: UserStreak };
      setStreak(payload?.data ?? (res as UserStreak) ?? null);
    } catch (err) {
      console.error('fetchStreak:', err);
    }
  }, []);

  const fetchPendingInjections = useCallback(async (enrollmentId: string) => {
    try {
      const res = await learningService.getPendingInjections(enrollmentId);
      // PhaseInjectionsView wraps with { success, data: [...] } — unwrap
      const payload = res as { data?: PhaseInjection[]; results?: PhaseInjection[] };
      const list = payload?.data ?? payload?.results ?? (Array.isArray(res) ? (res as PhaseInjection[]) : []);
      setPendingInjections(list);
    } catch (err) {
      console.error('fetchPendingInjections:', err);
    }
  }, []);

  const fetchPendingRefreshers = useCallback(async () => {
    try {
      const res = await learningService.getPendingRefreshers();
      const payload = res as { results?: SkillRefresher[] };
      const list = payload?.results ?? (Array.isArray(res) ? (res as SkillRefresher[]) : []);
      setPendingRefreshers(list);
    } catch (err) {
      console.error('fetchPendingRefreshers:', err);
    }
  }, []);

  // ── Path Generation ─────────────────────────────────────────────────────

  /**
   * Generate a fully personalized learning path on the server (1 LLM call).
   * Pass enriched context so Gemini can produce a unique path per user.
   */
  const generatePath = useCallback(
    async (params: {
      targetCareer?: string;   // free-text career name from Gemini prediction
      targetCareerID?: string; // optional DB UUID
      currentSkills?: string[];
      preferredDifficulty?: string;
      weeklyHours?: number;
      learningStyle?: string;
      timelineWeeks?: number;
      experienceYears?: number;
    }) => {
      setIsGenerating(true);
      try {
        const res = await learningService.generatePersonalizedPath({
          target_career_id: params.targetCareerID,
          // Always send the free-text title so the backend uses it as target_role
          // in the Gemini prompt even when there is no matching DB career entry.
          target_career_title: params.targetCareer,
          current_skills: params.currentSkills,
          preferred_difficulty: params.preferredDifficulty ?? 'intermediate',
          weekly_hours: params.weeklyHours ?? 10,
          learning_style: params.learningStyle ?? 'mixed',
          timeline_weeks: params.timelineWeeks ?? 12,
        });
        const enrollment = res as Enrollment;
        if (enrollment) {
          setActiveEnrollment(enrollment);
          await fetchEnrollments();
        }
        toast({ title: 'Learning path ready!', description: 'Your personalized path has been created.' });
        return enrollment;
      } catch (err: unknown) {
        console.error('generatePath error:', err);
        toast({ title: 'Generation failed', description: (err as { message?: string })?.message, variant: 'destructive' });
        throw err;
      } finally {
        setIsGenerating(false);
      }
    },
    [fetchEnrollments, toast],
  );

  // ── Resource Completion ─────────────────────────────────────────────────

  const completeResource = useCallback(
    async (resourceId: string) => {
      try {
        await learningService.updateResourceProgress(resourceId, { status: 'completed' });
        if (activeEnrollment) {
          const res = await learningService.getEnrollment(activeEnrollment.id);
          setActiveEnrollment((res as Enrollment) ?? null);
        }
        toast({ title: 'Resource completed!' });
      } catch (err: unknown) {
        toast({ title: 'Failed to mark complete', description: (err as { message?: string })?.message, variant: 'destructive' });
      }
    },
    [activeEnrollment, toast],
  );

  // ── Checkpoint ──────────────────────────────────────────────────────────

  const submitCheckpoint = useCallback(
    async (checkpointId: string, answers: Record<string, string>) => {
      try {
        const res = await learningService.submitCheckpointAnswers(checkpointId, answers);
        const result = res as { passed?: boolean; score?: number };
        if (result?.passed) {
          toast({ title: 'Checkpoint Passed! 🎉', description: `Score: ${result.score}%` });
        } else {
          toast({
            title: 'Keep going!',
            description: `Score: ${result?.score ?? 0}%. Adaptive content is being prepared.`,
            variant: 'destructive',
          });
        }
        return result;
      } catch (err: unknown) {
        toast({ title: 'Submission failed', description: (err as { message?: string })?.message, variant: 'destructive' });
        throw err;
      }
    },
    [toast],
  );

  // ── Projects ────────────────────────────────────────────────────────────

  const submitProject = useCallback(
    async (data: ProjectSubmissionData) => {
      try {
        const res = await learningService.submitProject(data);
        toast({
          title: 'Project submitted!',
          description: 'AI review is in progress. We\'ll notify you when done.',
        });
        return res;
      } catch (err: unknown) {
        toast({ title: 'Submission failed', description: (err as { message?: string })?.message, variant: 'destructive' });
        throw err;
      }
    },
    [toast],
  );

  const submitCertificate = useCallback(
    async (data: CertificateSubmitData) => {
      try {
        const res = await learningService.submitCertificate(data);
        toast({
          title: 'Certificate submitted!',
          description: 'Verification is in progress.',
        });
        return res;
      } catch (err: unknown) {
        toast({ title: 'Submission failed', description: (err as { message?: string })?.message, variant: 'destructive' });
        throw err;
      }
    },
    [toast],
  );

  // ── Injections ──────────────────────────────────────────────────────────

  const completeInjection = useCallback(
    async (injectionId: string, quizAnswers?: Record<string, string>) => {
      try {
        await learningService.completeInjection(injectionId, quizAnswers);
        setPendingInjections((prev) => prev.filter((i) => i.id !== injectionId));
        toast({ title: 'Adaptive content completed!' });
      } catch (err: unknown) {
        toast({ title: 'Failed', description: (err as { message?: string })?.message, variant: 'destructive' });
      }
    },
    [toast],
  );

  // ── WebSocket Event Handler ─────────────────────────────────────────────

  /**
   * Call this from the Learning page's RealtimeClient subscription.
   * Handles all learning-specific WebSocket events pushed by Celery tasks.
   */
  const handleWebSocketEvent = useCallback(
    (event: { type: string; payload: unknown }) => {
      const payload = (event.payload ?? {}) as {
        score?: number;
        course_name?: string;
        current_streak?: number;
        skill_name?: string;
        achievements?: Array<{ title?: string }>;
      };
      switch (event.type) {
        case 'adaptive_content_ready':
          toast({
            title: 'Adaptive content ready',
            description: 'New learning resources have been added based on your quiz results.',
          });
          if (activeEnrollment) fetchPendingInjections(activeEnrollment.id);
          break;

        case 'project_review_complete':
          toast({
            title: 'Project reviewed!',
            description: `AI score: ${payload?.score ?? '—'}%.`,
          });
          break;

        case 'certificate_verified':
          toast({
            title: 'Certificate verified!',
            description: `${payload?.course_name ?? 'Your certificate'} has been verified.`,
          });
          break;

        case 'streak_updated':
          setStreak((prev) =>
            prev
              ? { ...prev, current_streak: payload?.current_streak ?? prev.current_streak }
              : null,
          );
          break;

        case 'refresher_quiz_available':
          toast({
            title: 'Skill refresher ready',
            description: `A short quiz on "${payload?.skill_name}" is waiting.`,
          });
          fetchPendingRefreshers();
          break;

        case 'achievements_earned':
          (payload?.achievements ?? []).forEach((a) => {
            toast({ title: `Achievement unlocked: ${a.title}` });
          });
          break;

        default:
          break;
      }
    },
    [activeEnrollment, fetchPendingInjections, fetchPendingRefreshers, toast],
  );

  // ── Effects ─────────────────────────────────────────────────────────────

  useEffect(() => {
    fetchEnrollments();
    fetchStreak();
    fetchPendingRefreshers();
  }, []);

  useEffect(() => {
    if (activeEnrollment) {
      fetchPendingInjections(activeEnrollment.id);
    }
  }, [activeEnrollment?.id]);

  // ── Return ───────────────────────────────────────────────────────────────

  return {
    // State
    enrollments,
    activeEnrollment,
    isLoading,
    isGenerating,
    streak,
    pendingInjections,
    pendingRefreshers,

    // Actions
    fetchEnrollments,
    fetchStreak,
    fetchPendingInjections,
    fetchPendingRefreshers,
    generatePath,
    completeResource,
    submitCheckpoint,
    submitProject,
    submitCertificate,
    completeInjection,
    setActiveEnrollment,

    // WebSocket handler (wire into RealtimeClient in Learning.tsx)
    handleWebSocketEvent,

    // Aliases & derived
    paths: enrollments.map((e) => e.learning_path),
    activePath: activeEnrollment?.learning_path ?? null,
    /** True once the first fetchEnrollments call has completed. Use to prevent premature auto-generate. */
    hasInitialLoaded,
  }
}