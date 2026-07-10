
import React, { useState, useEffect, useCallback, useRef } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { interviewService, handleApiError } from '@/services/interview.service';

// ─── tiny helpers ────────────────────────────────────────────────────────────

const ScoreBadge: React.FC<{ score: number | null | undefined }> = ({ score }) => {
  if (score == null) return <span className="text-xs text-muted-foreground">—</span>;
  const color = score >= 80 ? 'text-green-600' : score >= 60 ? 'text-yellow-600' : 'text-red-500';
  return <span className={`font-semibold ${color}`}>{score}/100</span>;
};

const TypeBadge: React.FC<{ type: string }> = ({ type }) => (
  <span className="inline-block rounded bg-blue-100 text-blue-800 text-xs px-2 py-0.5 capitalize">
    {type.replace(/_/g, ' ')}
  </span>
);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const fmtSeconds = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const pickMediaMimeType = (mode: InputMode) => {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return mode === 'video' ? 'video/webm' : 'audio/webm';
  }

  const candidates = mode === 'video'
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
    : ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];

  return candidates.find((value) => MediaRecorder.isTypeSupported(value))
    ?? (mode === 'video' ? 'video/webm' : 'audio/webm');
};

const fileExtFromMime = (mimeType: string, fallback: 'webm' | 'mp4' = 'webm') => {
  if (mimeType.includes('ogg')) return 'ogg';
  if (mimeType.includes('mp4')) return 'mp4';
  if (mimeType.includes('wav')) return 'wav';
  if (mimeType.includes('webm')) return 'webm';
  return fallback;
};

// ─── types ───────────────────────────────────────────────────────────────────

type Phase =
  | 'dashboard'
  | 'setup'
  | 'practicing'
  | 'completed'
  | 'real_overview'
  | 'real_config'
  | 'real_test'
  | 'real_test_result'
  | 'real_final';
type InputMode = 'text' | 'voice' | 'video';
type ActivePracticeMode = 'quick' | 'real_technical' | 'real_hr';
type RealSection = 'technical_round' | 'technical_interview' | 'hr_round';

interface RoundQuestion {
  question_id: string;
  type: string;
  prompt: string;
  options?: string[];
  max_score?: number;
}

interface RoundDetailData {
  round_id: string;
  type: string;
  instructions?: string;
  status?: string;
  questions: RoundQuestion[];
}

interface RoundFeedbackData {
  round_id: string;
  score: number;
  feedback?: string;
  strengths?: Array<string | { area?: string; advice?: string }>;
  improvements?: Array<string | { area?: string; advice?: string }>;
}

interface SetupConfig {
  session_type: string;
  difficulty: string;
  num_questions: number;
  question_types: string[];
}

interface InterviewStats {
  total_sessions?: number;
  average_score?: number | string | null;
  total_questions_answered?: number;
  total_practice_time_minutes?: number;
}

interface SessionSummary {
  id: string;
  title?: string;
  session_type: string;
  questions_answered?: number;
  num_questions?: number;
  completed_at?: string;
  overall_score?: number | null;
}

interface UpcomingSchedule {
  id: string;
  job_title?: string;
  company_name?: string;
  interview_type?: string;
  meeting_link?: string;
  scheduled_at: string;
  status?: string;
}

interface InterviewTip {
  id: string;
  title?: string;
  content?: string;
  category?: string;
}

interface ConfidenceMetrics {
  total_sessions?: number;
  overall_confidence?: number;
  improvement_rate?: number;
  by_question_type?: Record<string, { confidence_level?: 'high' | 'medium' | 'low'; average_score?: number | string }>;
}

interface InterviewQuestionData {
  question_type?: string;
  difficulty?: string;
  question?: string;
  situation_hint?: string;
  task_hint?: string;
  action_hint?: string;
  result_hint?: string;
}

interface InterviewResponseData {
  id: string;
  question?: InterviewQuestionData;
}

interface FeedbackData {
  ai_score?: number;
  ai_feedback?: string;
  response_text?: string;
  content_score?: number | null;
  structure_score?: number | null;
  clarity_score?: number | null;
  relevance_score?: number | null;
  ai_analysis?: {
    suggestions?: string[];
    best_answer?: string;
    transcript_source?: string;
    input_mode?: string;
  };
}

interface SessionCompletionData {
  overall_score?: number | null;
  ai_feedback?: string;
  strengths?: Array<string | { area?: string; advice?: string }>;
  improvements?: Array<string | { area?: string; advice?: string }>;
}

const normalizeFeedbackPoint = (item: unknown): string => {
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object') {
    const maybe = item as { area?: unknown; advice?: unknown };
    const area = typeof maybe.area === 'string' ? maybe.area.trim() : '';
    const advice = typeof maybe.advice === 'string' ? maybe.advice.trim() : '';
    if (area && advice) return `${area}: ${advice}`;
    if (area) return area;
    if (advice) return advice;
  }
  return String(item ?? '');
};

interface RealSectionConfig {
  career_text: string;
  difficulty: 'easy' | 'medium' | 'hard';
  num_questions: number;
  time_minutes: number;
  technical_mcq_count: number;
  coding_count: number;
  coding_language: string;
  coding_mode: 'logic' | 'function' | 'leetcode';
}

// ─── component ───────────────────────────────────────────────────────────────

const Interview: React.FC = () => {
  const { toast } = useToast();

  // ── data states ──
  const [stats, setStats] = useState<InterviewStats | null>(null);
  const [recentSessions, setRecentSessions] = useState<SessionSummary[]>([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState<UpcomingSchedule[]>([]);
  const [tips, setTips] = useState<InterviewTip[]>([]);
  const [confidenceMetrics, setConfidenceMetrics] = useState<ConfidenceMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ── phase ──
  const [phase, setPhase] = useState<Phase>('dashboard');
  const [activePracticeMode, setActivePracticeMode] = useState<ActivePracticeMode>('quick');

  // ── setup ──
  const [setupConfig, setSetupConfig] = useState<SetupConfig>({
    session_type: 'practice',
    difficulty: 'medium',
    num_questions: 5,
    question_types: [],
  });

  // ── practicing ──
  const [sessionId, setSessionId] = useState<string>('');
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);       // 0-based
  const [currentResponse, setCurrentResponse] = useState<InterviewResponseData | null>(null);
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [answer, setAnswer] = useState('');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string>('');
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>('');
  const [recordingState, setRecordingState] = useState<'idle' | 'recording'>('idle');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isMediaSupported, setIsMediaSupported] = useState(true);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const [startTime, setStartTime] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedFeedback, setSubmittedFeedback] = useState<FeedbackData | null>(null);

  // ── completed ──
  const [sessionResult, setSessionResult] = useState<SessionCompletionData | null>(null);

  // ── real interview staged flow ──
  const [realCurrentStage, setRealCurrentStage] = useState<'technical_test' | 'technical_interview' | 'hr_interview' | 'done'>('technical_test');
  const [selectedRealSection, setSelectedRealSection] = useState<RealSection>('technical_round');
  const [realTestSessionId, setRealTestSessionId] = useState<string>('');
  const [realTestDetail, setRealTestDetail] = useState<RoundDetailData | null>(null);
  const [realTestAnswers, setRealTestAnswers] = useState<Record<string, string>>({});
  const [realTestSecondsLeft, setRealTestSecondsLeft] = useState<number>(25 * 60);
  const [realTestFeedback, setRealTestFeedback] = useState<RoundFeedbackData | null>(null);
  const [realTechnicalResult, setRealTechnicalResult] = useState<SessionCompletionData | null>(null);
  const [realHrResult, setRealHrResult] = useState<SessionCompletionData | null>(null);
  const [realConfig, setRealConfig] = useState<RealSectionConfig>({
    career_text: '',
    difficulty: 'medium',
    num_questions: 6,
    time_minutes: 25,
    technical_mcq_count: 3,
    coding_count: 3,
    coding_language: 'python',
    coding_mode: 'function',
  });

  // ── load dashboard data ──────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const [statsRes, sessionsRes, schedulesRes, tipsRes, metricsRes] = await Promise.allSettled([
      interviewService.getStats(),
      interviewService.listSessions({ status: 'completed' }),
      interviewService.getUpcomingSchedules(30),
      interviewService.getFeaturedTips(),
      interviewService.getConfidenceMetrics(),
    ]);

    if (statsRes.status === 'fulfilled') setStats((statsRes.value as InterviewStats) ?? null);

    if (sessionsRes.status === 'fulfilled') {
      const raw = sessionsRes.value as { results?: SessionSummary[] } | SessionSummary[];
      const list: SessionSummary[] = Array.isArray(raw) ? raw : (raw.results ?? []);
      setRecentSessions(list.slice(0, 5));
    }

    if (schedulesRes.status === 'fulfilled') {
      const raw = schedulesRes.value as { results?: UpcomingSchedule[] } | UpcomingSchedule[];
      setUpcomingSchedules(Array.isArray(raw) ? raw : (raw.results ?? []));
    }

    if (tipsRes.status === 'fulfilled') {
      const raw = tipsRes.value as { results?: InterviewTip[] } | InterviewTip[];
      const tipList = Array.isArray(raw) ? raw : (raw.results ?? []);
      setTips(tipList.slice(0, 3));
    }

    if (metricsRes.status === 'fulfilled') {
      setConfidenceMetrics((metricsRes.value as ConfidenceMetrics) ?? null);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    const supported = typeof window !== 'undefined'
      && !!(navigator.mediaDevices?.getUserMedia)
      && typeof MediaRecorder !== 'undefined';
    setIsMediaSupported(supported);
  }, []);

  useEffect(() => {
    if (recordingState !== 'recording') return;
    const timer = window.setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recordingState]);

  useEffect(() => {
    if (phase !== 'real_test') return;
    if (realTestSecondsLeft <= 0) {
      if (realTestSessionId) {
        void submitRealTechnicalTest();
      }
      return;
    }
    const timer = window.setInterval(() => {
      setRealTestSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, realTestSecondsLeft, realTestSessionId]);

  useEffect(() => {
    if (!audioBlob) {
      setAudioPreviewUrl('');
      return;
    }
    const nextUrl = URL.createObjectURL(audioBlob);
    setAudioPreviewUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [audioBlob]);

  useEffect(() => {
    if (!videoBlob) {
      setVideoPreviewUrl('');
      return;
    }
    const nextUrl = URL.createObjectURL(videoBlob);
    setVideoPreviewUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [videoBlob]);

  // ── practice session flow ────────────────────────────────────────────────

  const fetchNextQuestion = async (sid: string, idx: number) => {
    const res = await interviewService.getNextQuestion(sid) as InterviewResponseData | { detail?: string } | null;
    // backend returns {detail: 'All questions answered.'} when done
    if (!res || ('detail' in res && res?.detail === 'All questions answered.')) {
      await finishSession(sid);
    } else {
      setCurrentResponse(res as InterviewResponseData);
      setAnswer('');
      setInputMode('text');
      stopActiveStream();
      setAudioBlob(null);
      setVideoBlob(null);
      setRecordingState('idle');
      setRecordingSeconds(0);
      setStartTime(Date.now());
      setCurrentIndex(idx);
      setSubmittedFeedback(null);
    }
  };

  const stopActiveStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  const startRecording = async (mode: InputMode) => {
    try {
      if (!isMediaSupported) {
        toast({
          title: 'Recording not supported',
          description: 'Use audio/video file upload instead on this browser.',
          variant: 'destructive',
        });
        return;
      }

      if (recordingState === 'recording') return;

      setRecordingSeconds(0);
      setAudioBlob(null);
      setVideoBlob(null);

      const constraints = mode === 'video'
        ? { audio: true, video: true }
        : { audio: true, video: false };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      mediaStreamRef.current = stream;

      const preferredMimeType = pickMediaMimeType(mode);
      const recorder = new MediaRecorder(stream, { mimeType: preferredMimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = () => {
        const blobMimeType = recorder.mimeType || preferredMimeType;
        const blob = new Blob(chunks, { type: blobMimeType });
        if (mode === 'video') {
          setVideoBlob(blob);
          setAudioBlob(null);
        } else {
          setAudioBlob(blob);
          setVideoBlob(null);
        }
        stopActiveStream();
        setRecordingState('idle');
      };

      mediaRecorderRef.current = recorder;
      setInputMode(mode);
      setRecordingState('recording');
      recorder.start();
    } catch (err) {
      toast({
        title: 'Recording unavailable',
        description: handleApiError(err),
        variant: 'destructive',
      });
      stopActiveStream();
      setRecordingState('idle');
      setRecordingSeconds(0);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recordingState === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleAudioFileSelect: React.ChangeEventHandler<HTMLInputElement> = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setInputMode('voice');
    setAudioBlob(file);
    setVideoBlob(null);
  };

  const handleVideoFileSelect: React.ChangeEventHandler<HTMLInputElement> = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setInputMode('video');
    setVideoBlob(file);
    setAudioBlob(null);
  };

  const startPractice = async () => {
    setIsSubmitting(true);
    try {
      const title = `Practice ${fmtDate(new Date().toISOString())}`;
      const body: Record<string, unknown> = {
        title,
        session_type: setupConfig.session_type,
        difficulty_preference: setupConfig.difficulty,
        num_questions: setupConfig.num_questions,
      };
      if (setupConfig.question_types.length > 0) {
        body.question_types = setupConfig.question_types;
      }

      const session = await interviewService.createSession(body) as { id: string };
      await interviewService.startSession(session.id);

      setActivePracticeMode('quick');
      setSessionId(session.id);
      setTotalQuestions(setupConfig.num_questions);
      setCurrentIndex(0);
      setSubmittedFeedback(null);

      await fetchNextQuestion(session.id, 0);
      setPhase('practicing');
    } catch (err) {
      toast({ title: 'Could not start session', description: handleApiError(err), variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openRealSectionConfig = (section: RealSection) => {
    setSelectedRealSection(section);
    setRealTestFeedback(null);
    setPhase('real_config');
  };

  const startConfiguredRealSection = async () => {
    setIsSubmitting(true);
    try {
      const commonPayload: Record<string, unknown> = {
        session_type: 'mock',
        difficulty_preference: realConfig.difficulty,
        duration_minutes: realConfig.time_minutes,
        target_company: realConfig.career_text,
        real_section: selectedRealSection,
        coding_language: realConfig.coding_language,
        coding_mode: realConfig.coding_mode,
      };

      const session = selectedRealSection === 'technical_round'
        ? await interviewService.createSession({
            ...commonPayload,
            title: `Technical Screening Round · ${fmtDate(new Date().toISOString())}`,
            question_types: ['technical', 'coding'],
            num_questions: Math.max(1, realConfig.technical_mcq_count + realConfig.coding_count),
            technical_mcq_count: realConfig.technical_mcq_count,
            coding_count: realConfig.coding_count,
            coding_language: realConfig.coding_language,
            coding_mode: realConfig.coding_mode,
          }) as { id: string }
        : selectedRealSection === 'technical_interview'
          ? await interviewService.createSession({
              ...commonPayload,
              title: `Technical Interview · ${fmtDate(new Date().toISOString())}`,
              question_types: ['technical', 'system_design'],
              num_questions: realConfig.num_questions,
            }) as { id: string }
          : await interviewService.createSession({
              ...commonPayload,
              title: `HR Interview · ${fmtDate(new Date().toISOString())}`,
              question_types: ['behavioral', 'situational'],
              num_questions: realConfig.num_questions,
            }) as { id: string };

      await interviewService.startSession(session.id);
      setRealTestSessionId(session.id);
      setRealTestAnswers({});
      setRealCurrentStage(
        selectedRealSection === 'technical_round'
          ? 'technical_test'
          : selectedRealSection === 'technical_interview'
            ? 'technical_interview'
            : 'hr_interview'
      );

      if (selectedRealSection === 'technical_round') {
        setRealTestSecondsLeft(realConfig.time_minutes * 60);
        const detail = await interviewService.getRoundDetail(session.id) as RoundDetailData;
        setRealTestDetail(detail);
        setPhase('real_test');
      } else {
        // Technical + HR rounds should run as live multimodal interviews with per-question feedback.
        setSessionId(session.id);
        setTotalQuestions(realConfig.num_questions);
        setCurrentIndex(0);
        setSubmittedFeedback(null);
        setActivePracticeMode(selectedRealSection === 'technical_interview' ? 'real_technical' : 'real_hr');
        await fetchNextQuestion(session.id, 0);
        setPhase('practicing');
      }
    } catch (err) {
      toast({ title: 'Could not start selected section', description: handleApiError(err), variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitRealTechnicalTest = async () => {
    if (!realTestSessionId || !realTestDetail) return;
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const answers = realTestDetail.questions.map((q) => ({
        question_id: q.question_id,
        answer: realTestAnswers[q.question_id] || '',
      }));

      await interviewService.submitRoundAnswers(realTestSessionId, { answers });
      const feedback = await interviewService.getRoundFeedback(realTestSessionId) as RoundFeedbackData;
      setRealTestFeedback(feedback);
      setPhase('real_test_result');
    } catch (err) {
      toast({ title: 'Could not submit section', description: handleApiError(err), variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitAnswer = async () => {
    if (!currentResponse) return;
    if (inputMode === 'text' && !answer.trim()) return;
    if (inputMode === 'voice' && !audioBlob) return;
    if (inputMode === 'video' && !videoBlob) return;

    setIsSubmitting(true);
    try {
      const timeSec = Math.round((Date.now() - startTime) / 1000);
      const responseId = String(currentResponse?.id ?? '');
      const formData = new FormData();
      formData.append('time_taken_seconds', String(timeSec));
      formData.append('self_notes', inputMode === 'text' ? 'input_mode:text' : `input_mode:${inputMode}`);

      if (inputMode === 'text') {
        formData.append('response_text', answer.trim());
      } else if (inputMode === 'voice' && audioBlob) {
        const audioExt = fileExtFromMime(audioBlob.type || 'audio/webm', 'webm');
        const audioType = audioBlob.type || 'audio/webm';
        formData.append('response_audio_file', new File([audioBlob], `answer-audio.${audioExt}`, { type: audioType }));
      } else if (inputMode === 'video' && videoBlob) {
        const videoExt = fileExtFromMime(videoBlob.type || 'video/webm', 'webm');
        const videoType = videoBlob.type || 'video/webm';
        formData.append('response_video_file', new File([videoBlob], `answer-video.${videoExt}`, { type: videoType }));
      }

      const result = await interviewService.submitResponse(responseId, formData) as FeedbackData;
      setSubmittedFeedback(result);
    } catch (err) {
      toast({ title: 'Submit failed', description: handleApiError(err), variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const goNextQuestion = async () => {
    setIsSubmitting(true);
    try {
      await fetchNextQuestion(sessionId, currentIndex + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  const finishSession = async (sid: string) => {
    try {
      const completed = await interviewService.completeSession(sid) as unknown as SessionCompletionData;
      setCurrentResponse(null);
      if (activePracticeMode === 'quick') {
        setSessionResult(completed);
        setPhase('completed');
      } else if (activePracticeMode === 'real_technical') {
        setRealTechnicalResult(completed);
        setPhase('real_final');
      } else if (activePracticeMode === 'real_hr') {
        setRealHrResult(completed);
        setPhase('real_final');
      }
      loadData();
    } catch (err) {
      toast({ title: 'Could not complete session', description: handleApiError(err), variant: 'destructive' });
    }
  };

  const resetToDashboard = () => {
    stopActiveStream();
    setPhase('dashboard');
    setActivePracticeMode('quick');
    setSessionId('');
    setCurrentResponse(null);
    setSessionResult(null);
    setSubmittedFeedback(null);
    setAnswer('');
    setAudioBlob(null);
    setVideoBlob(null);
    setInputMode('text');
    setRecordingState('idle');
    setRecordingSeconds(0);

    setRealCurrentStage('technical_test');
    setSelectedRealSection('technical_round');
    setRealTestSessionId('');
    setRealTestDetail(null);
    setRealTestAnswers({});
    setRealTestSecondsLeft(25 * 60);
    setRealTestFeedback(null);
    setRealTechnicalResult(null);
    setRealHrResult(null);
  };

  useEffect(() => () => {
    stopActiveStream();
  }, []);

  // ── render ───────────────────────────────────────────────────────────────

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto p-4 space-y-6">

        {/* ── Dashboard ────────────────────────────────────────────────── */}
        {phase === 'dashboard' && (
          <>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Interview Practice</h1>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setPhase('real_overview')} disabled={isLoading}>
                  Real Interview
                </Button>
                <Button onClick={() => setPhase('setup')} disabled={isLoading}>
                  + Quick Practice
                </Button>
              </div>
            </div>

            {/* Stats */}
            {stats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Sessions', value: stats.total_sessions ?? 0 },
                  { label: 'Avg Score', value: stats.average_score != null ? `${stats.average_score}` : '—' },
                  { label: 'Questions', value: stats.total_questions_answered ?? 0 },
                  { label: 'Practice (min)', value: stats.total_practice_time_minutes ?? 0 },
                ].map((s) => (
                  <div key={s.label} className="border rounded-lg p-3 text-center">
                    <div className="text-xl font-bold">{s.value}</div>
                    <div className="text-xs text-muted-foreground">{s.label}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Confidence Metrics */}
            {confidenceMetrics && (confidenceMetrics.total_sessions ?? 0) > 0 && (
              <section className="border rounded-lg p-4 space-y-2 bg-gradient-to-r from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20">
                <h2 className="font-semibold text-sm flex items-center gap-2">
                  📈 Your Confidence Score
                </h2>
                <div className="flex items-center gap-4 flex-wrap">
                  <div>
                    <span className="text-3xl font-bold text-primary">{confidenceMetrics.overall_confidence}</span>
                    <span className="text-muted-foreground text-sm">/100</span>
                  </div>
                  {confidenceMetrics.improvement_rate !== 0 && (
                    <div className={`text-sm font-medium ${confidenceMetrics.improvement_rate > 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {confidenceMetrics.improvement_rate > 0 ? '▲' : '▼'} {Math.abs(confidenceMetrics.improvement_rate)} pts over last {confidenceMetrics.total_sessions} sessions
                    </div>
                  )}
                </div>
                {confidenceMetrics.by_question_type && Object.keys(confidenceMetrics.by_question_type).length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {Object.entries(confidenceMetrics.by_question_type as Record<string, { confidence_level?: string; average_score?: number | string }>).map(([type, data]) => (
                      <span key={type} className={`text-xs px-2 py-0.5 rounded-full border capitalize ${
                        data.confidence_level === 'high' ? 'border-green-400 text-green-700 bg-green-50 dark:bg-green-950/30'
                        : data.confidence_level === 'medium' ? 'border-yellow-400 text-yellow-700 bg-yellow-50 dark:bg-yellow-950/30'
                        : 'border-red-400 text-red-700 bg-red-50 dark:bg-red-950/30'
                      }`}>
                        {type.replace(/_/g, ' ')}: {data.average_score}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Upcoming real interviews */}
            {upcomingSchedules.length > 0 && (
              <section>
                <h2 className="font-semibold mb-2">Upcoming Interviews</h2>
                <ul className="space-y-2">
                  {upcomingSchedules.map((s) => (
                    <li key={s.id} className="border rounded-lg p-3 flex justify-between items-start">
                      <div>
                        <div className="font-medium">{s.job_title || 'Interview'}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.company_name ?? ''} · <span className="capitalize">{s.interview_type?.replace(/_/g, ' ')}</span>
                        </div>
                        {s.meeting_link && (
                          <a href={s.meeting_link} target="_blank" rel="noreferrer"
                            className="text-xs text-blue-600 underline">
                            Join Meeting
                          </a>
                        )}
                      </div>
                      <div className="text-right text-xs text-muted-foreground">
                        <div>{fmtDateTime(s.scheduled_at)}</div>
                        <span className="capitalize">{s.status}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Recent sessions */}
            <section>
              <h2 className="font-semibold mb-2">Recent Practice Sessions</h2>
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : recentSessions.length === 0 ? (
                <div className="border rounded-lg p-6 text-center text-muted-foreground">
                  <p className="mb-3">No practice sessions yet.</p>
                  <Button variant="outline" onClick={() => setPhase('setup')}>
                    Start your first session
                  </Button>
                </div>
              ) : (
                <ul className="space-y-2">
                  {recentSessions.map((s) => (
                    <li key={s.id} className="border rounded-lg p-3 flex justify-between items-center">
                      <div>
                        <div className="font-medium text-sm">{s.title}</div>
                        <div className="text-xs text-muted-foreground space-x-1">
                          <TypeBadge type={s.session_type} />
                          <span>· {s.questions_answered ?? 0}/{s.num_questions} answered</span>
                          {s.completed_at && <span>· {fmtDate(s.completed_at)}</span>}
                        </div>
                      </div>
                      <ScoreBadge score={s.overall_score} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Interview Tips */}
            {tips.length > 0 && (
              <section>
                <h2 className="font-semibold mb-2 text-sm">💡 Interview Tips</h2>
                <div className="space-y-2">
                  {tips.map((tip) => (
                    <div key={tip.id} className="border rounded-lg p-3 bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
                      <div className="font-medium text-sm">{tip.title}</div>
                      {tip.content && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{tip.content}</p>
                      )}
                      {tip.category && (
                        <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 capitalize">
                          {tip.category.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* ── Real Interview Overview ────────────────────────────────── */}
        {phase === 'real_overview' && (
          <div className="border rounded-lg p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Real Interview Journey</h2>
              <Button variant="ghost" size="sm" onClick={() => setPhase('dashboard')}>← Back</Button>
            </div>

            <div className="border rounded-lg p-3 bg-muted/30 text-sm">
              Recommended order: <span className="font-medium">1) Technical Screening</span> → <span className="font-medium">2) Technical Interview</span> → <span className="font-medium">3) HR Interview</span>
            </div>

            <div className="grid gap-3">
              <button type="button" className="border rounded-lg p-3 text-left hover:border-primary hover:bg-primary/5 transition-colors" onClick={() => openRealSectionConfig('technical_round')}>
                <p className="text-sm font-medium">Step 1: Technical Screening Round</p>
                <p className="text-xs text-muted-foreground mt-1">MCQ + coding screening similar to online rounds.</p>
              </button>
              <button type="button" className="border rounded-lg p-3 text-left hover:border-primary hover:bg-primary/5 transition-colors" onClick={() => openRealSectionConfig('technical_interview')}>
                <p className="text-sm font-medium">Step 2: Technical Interview</p>
                <p className="text-xs text-muted-foreground mt-1">Role-specific technical and system design discussion prompts.</p>
              </button>
              <button type="button" className="border rounded-lg p-3 text-left hover:border-primary hover:bg-primary/5 transition-colors" onClick={() => openRealSectionConfig('hr_round')}>
                <p className="text-sm font-medium">Step 3: HR Interview</p>
                <p className="text-xs text-muted-foreground mt-1">Behavioral and situational round with communication assessment.</p>
              </button>
            </div>
          </div>
        )}

        {/* ── Real Section Config ───────────────────────────────────── */}
        {phase === 'real_config' && (
          <div className="border rounded-lg p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold capitalize">Configure {selectedRealSection.replace(/_/g, ' ')}</h2>
              <Button variant="ghost" size="sm" onClick={() => setPhase('real_overview')}>← Back</Button>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Career</label>
              <input
                type="text"
                className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                placeholder="Enter career (e.g., Frontend Developer, Data Scientist)"
                value={realConfig.career_text}
                onChange={(e) => setRealConfig((c) => ({ ...c, career_text: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Difficulty</label>
              <div className="flex gap-2">
                {(['easy', 'medium', 'hard'] as const).map((difficulty) => (
                  <button
                    key={difficulty}
                    type="button"
                    onClick={() => setRealConfig((c) => ({ ...c, difficulty }))}
                    className={`px-4 py-1.5 rounded border text-sm capitalize transition-colors ${realConfig.difficulty === difficulty ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'}`}
                  >
                    {difficulty}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-2">No. of Questions</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  value={realConfig.num_questions}
                  onChange={(e) => setRealConfig((c) => ({ ...c, num_questions: Number(e.target.value) || 6 }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Time (minutes)</label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  value={realConfig.time_minutes}
                  onChange={(e) => setRealConfig((c) => ({ ...c, time_minutes: Number(e.target.value) || 30 }))}
                />
              </div>
            </div>

            {selectedRealSection === 'technical_round' && (
              <div className="space-y-3 border rounded-lg p-3">
                <p className="text-sm font-medium">Technical Screening Inputs</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">MCQ Count</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                      value={realConfig.technical_mcq_count}
                      onChange={(e) => setRealConfig((c) => ({ ...c, technical_mcq_count: Number(e.target.value) || 1 }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Coding Count</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                      value={realConfig.coding_count}
                      onChange={(e) => setRealConfig((c) => ({ ...c, coding_count: Number(e.target.value) || 1 }))}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Total Screening Questions: {Math.max(0, realConfig.technical_mcq_count) + Math.max(0, realConfig.coding_count)}
                </p>
              </div>
            )}

            {selectedRealSection === 'technical_round' && (
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Preferred Coding Language</label>
                  <select
                    className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                    value={realConfig.coding_language}
                    onChange={(e) => setRealConfig((c) => ({ ...c, coding_language: e.target.value }))}
                  >
                    {['python', 'javascript', 'java', 'cpp'].map((language) => (
                      <option key={language} value={language}>{language}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Coding Mode</label>
                  <select
                    className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                    value={realConfig.coding_mode}
                    onChange={(e) => setRealConfig((c) => ({ ...c, coding_mode: e.target.value as RealSectionConfig['coding_mode'] }))}
                  >
                    <option value="logic">Logic only</option>
                    <option value="function">Function style</option>
                    <option value="leetcode">LeetCode style</option>
                  </select>
                </div>
              </div>
            )}

            <Button onClick={startConfiguredRealSection} disabled={isSubmitting || !realConfig.career_text.trim() || realConfig.num_questions < 1} className="w-full">
              {isSubmitting ? 'Starting…' : 'Start This Step'}
            </Button>
          </div>
        )}

        {/* ── Real Technical Test ────────────────────────────────────── */}
        {phase === 'real_test' && (
          <div className="space-y-4">
            {(() => {
              const orderedQuestions = (() => {
                const list = realTestDetail?.questions ?? [];
                if (selectedRealSection !== 'technical_round') return list;
                const mcq = list.filter((q) => q.type === 'mcq');
                const coding = list.filter((q) => q.type === 'coding');
                const other = list.filter((q) => q.type !== 'mcq' && q.type !== 'coding');
                return [...mcq, ...coding, ...other];
              })();

              return (
                <>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {selectedRealSection === 'technical_round'
                  ? 'Step 1: Technical Screening Round'
                  : selectedRealSection === 'technical_interview'
                    ? 'Step 2: Technical Interview'
                    : 'Step 3: HR Interview'}
              </h2>
              <div className={`text-sm font-semibold ${realTestSecondsLeft <= 120 ? 'text-red-500' : 'text-muted-foreground'}`}>
                Time Left: {fmtSeconds(realTestSecondsLeft)}
              </div>
            </div>

            {realTestDetail?.instructions && (
              <div className="border rounded-lg p-3 bg-muted/40 text-sm">
                {realTestDetail.instructions}
              </div>
            )}

            <div className="border rounded-lg p-3 bg-muted/20 text-xs text-muted-foreground">
              Coding answers format: <span className="font-medium text-foreground">{realConfig.coding_mode}</span> · Language: <span className="font-medium text-foreground">{realConfig.coding_language}</span>
            </div>

            <div className="space-y-3">
              {orderedQuestions.map((q, idx) => (
                <div key={q.question_id} className="border rounded-lg p-4 space-y-3">
                  <p className="font-medium text-sm">Q{idx + 1}. {q.prompt}</p>

                  {q.type === 'mcq' && q.options && q.options.length > 0 ? (
                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const selected = realTestAnswers[q.question_id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setRealTestAnswers((prev) => ({ ...prev, [q.question_id]: opt }))}
                            className={`w-full text-left px-3 py-2 rounded border text-sm transition-colors ${selected ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {q.type === 'coding' && (
                        <p className="text-xs text-muted-foreground">Write a {realConfig.coding_mode} answer in {realConfig.coding_language}. Include time/space complexity briefly.</p>
                      )}
                      <textarea
                        className="w-full border rounded-lg p-3 min-h-[110px] text-sm resize-y focus:outline-none focus:ring-1 focus:ring-primary bg-background text-foreground placeholder:text-muted-foreground"
                        placeholder={q.type === 'coding' ? 'Write your coding solution...' : 'Type your answer…'}
                        value={realTestAnswers[q.question_id] ?? ''}
                        onChange={(e) => setRealTestAnswers((prev) => ({ ...prev, [q.question_id]: e.target.value }))}
                        disabled={isSubmitting}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <Button onClick={submitRealTechnicalTest} disabled={isSubmitting || !realTestDetail} className="w-full">
              {isSubmitting ? 'Submitting…' : 'Submit Section'}
            </Button>
                </>
              );
            })()}
          </div>
        )}

        {/* ── Real Stage Result ──────────────────────────────────────── */}
        {phase === 'real_test_result' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-center">
              {selectedRealSection === 'technical_round'
                ? 'Step 1 Result: Technical Screening'
                : selectedRealSection === 'technical_interview'
                  ? 'Step 2 Result: Technical Interview'
                  : 'Step 3 Result: HR Interview'}
            </h2>

            {realTestFeedback && (
              <div className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Overall Score</span>
                  <ScoreBadge score={realTestFeedback.score} />
                </div>
                {realTestFeedback.feedback && (
                  <p className="text-sm leading-relaxed">{realTestFeedback.feedback}</p>
                )}
                {(realTestFeedback.strengths?.length ?? 0) > 0 && (
                  <div>
                    <p className="text-xs font-medium mb-1">Strengths</p>
                    <ul className="list-disc pl-4 text-xs text-muted-foreground space-y-0.5">
                      {realTestFeedback.strengths?.slice(0, 4).map((item, index) => <li key={index}>{normalizeFeedbackPoint(item)}</li>)}
                    </ul>
                  </div>
                )}
                {(realTestFeedback.improvements?.length ?? 0) > 0 && (
                  <div>
                    <p className="text-xs font-medium mb-1">Improve</p>
                    <ul className="list-disc pl-4 text-xs text-muted-foreground space-y-0.5">
                      {realTestFeedback.improvements?.slice(0, 4).map((item, index) => <li key={index}>{normalizeFeedbackPoint(item)}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              {selectedRealSection === 'technical_round' && (
                <Button
                  onClick={() => {
                    setSelectedRealSection('technical_interview');
                    setPhase('real_config');
                  }}
                  className="w-full"
                >
                  Continue to Step 2 →
                </Button>
              )}
              {selectedRealSection === 'technical_interview' && (
                <Button
                  onClick={() => {
                    setSelectedRealSection('hr_round');
                    setPhase('real_config');
                  }}
                  className="w-full"
                >
                  Continue to Step 3 →
                </Button>
              )}
              <Button variant="outline" onClick={() => setPhase('real_overview')} className="w-full">
                Back to Real Interview
              </Button>
            </div>
          </div>
        )}

        {/* ── Setup ────────────────────────────────────────────────────── */}
        {phase === 'setup' && (
          <div className="border rounded-lg p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Configure Practice Session</h2>
              <Button variant="ghost" size="sm" onClick={() => setPhase('dashboard')}>← Back</Button>
            </div>

            {/* Question focus */}
            <div>
              <label className="block text-sm font-medium mb-2">Question Focus</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: [], label: 'All Types' },
                  { value: ['behavioral'], label: 'Behavioral' },
                  { value: ['technical'], label: 'Technical' },
                  { value: ['situational'], label: 'Situational' },
                  { value: ['system_design'], label: 'System Design' },
                ].map((opt) => {
                  const isSelected = JSON.stringify(setupConfig.question_types) === JSON.stringify(opt.value);
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSetupConfig((c) => ({ ...c, question_types: opt.value }))}
                      className={`px-3 py-1 rounded border text-sm transition-colors ${isSelected ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-sm font-medium mb-2">Difficulty</label>
              <div className="flex gap-2">
                {['easy', 'medium', 'hard'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSetupConfig((c) => ({ ...c, difficulty: d }))}
                    className={`px-4 py-1.5 rounded border text-sm capitalize transition-colors ${setupConfig.difficulty === d ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'}`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Number of questions */}
            <div>
              <label className="block text-sm font-medium mb-2">Number of Questions</label>
              <div className="flex gap-2">
                {[5, 10, 15].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSetupConfig((c) => ({ ...c, num_questions: n }))}
                    className={`px-4 py-1.5 rounded border text-sm transition-colors ${setupConfig.num_questions === n ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <Button onClick={startPractice} disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Starting…' : 'Begin Session'}
            </Button>
          </div>
        )}

        {/* ── Practicing ───────────────────────────────────────────────── */}
        {phase === 'practicing' && currentResponse && (
          <div className="space-y-4">
            {activePracticeMode !== 'quick' && (
              <div className="border rounded-lg px-3 py-2 text-sm bg-muted/30">
                Live Round: <span className="font-medium capitalize">{activePracticeMode === 'real_technical' ? 'Technical Interview' : 'HR Interview'}</span>
              </div>
            )}
            {/* Progress bar */}
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Question {currentIndex + 1} of {totalQuestions}</span>
                <div className="flex items-center gap-1">
                  <TypeBadge type={currentResponse.question?.question_type ?? 'question'} />
                  <span className="text-muted-foreground capitalize">{currentResponse.question?.difficulty}</span>
                </div>
              </div>
              <div className="w-full bg-gray-100 rounded h-1.5">
                <div
                  className="bg-primary h-1.5 rounded transition-all"
                  style={{ width: `${(currentIndex / totalQuestions) * 100}%` }}
                />
              </div>
            </div>

            {/* Question card */}
            <div className="border rounded-lg p-4 bg-muted/40">
              <p className="font-medium leading-relaxed">
                {currentResponse.question?.question ?? 'Loading question…'}
              </p>
            </div>

            {/* STAR hint for behavioral */}
            {!submittedFeedback && currentResponse.question?.question_type === 'behavioral' && (
              <details className="text-xs border rounded-lg px-3 py-2 bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800 cursor-pointer">
                <summary className="select-none font-medium text-blue-700 dark:text-blue-300">
                  💡 STAR Framework hint (click to expand)
                </summary>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-muted-foreground">
                  {(
                    [
                      { label: 'Situation', key: 'situation_hint', fallback: 'Set the context — when & where did this happen?' },
                      { label: 'Task', key: 'task_hint', fallback: 'What was your responsibility or goal?' },
                      { label: 'Action', key: 'action_hint', fallback: 'What specific steps did YOU take?' },
                      { label: 'Result', key: 'result_hint', fallback: 'What was the outcome? Quantify if possible.' },
                    ] as { label: string; key: keyof typeof currentResponse.question; fallback: string }[]
                  ).map(({ label, key, fallback }) => (
                    <div key={label} className="flex gap-1.5">
                      <span className="font-semibold text-blue-600 dark:text-blue-400 shrink-0">{label[0]}:</span>
                      <span>{(currentResponse.question?.[key] as string) || fallback}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}

            {/* Answer input */}
            {!submittedFeedback && (
              <>
                <div className="flex flex-wrap gap-2">
                  {([
                    { key: 'text', label: '✍️ Text' },
                    { key: 'voice', label: '🎤 Voice' },
                    { key: 'video', label: '🎥 Video' },
                  ] as { key: InputMode; label: string }[]).map((mode) => (
                    <button
                      key={mode.key}
                      type="button"
                      onClick={() => {
                        stopActiveStream();
                        setRecordingState('idle');
                        setRecordingSeconds(0);
                        setInputMode(mode.key);
                        setAudioBlob(null);
                        setVideoBlob(null);
                      }}
                      className={`px-3 py-1.5 rounded border text-sm transition-colors ${inputMode === mode.key ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary'}`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {inputMode === 'text' && (
                  <textarea
                    className="w-full border rounded-lg p-3 min-h-[140px] text-sm resize-y focus:outline-none focus:ring-1 focus:ring-primary bg-background text-foreground placeholder:text-muted-foreground"
                    placeholder="Type your answer here…"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    disabled={isSubmitting}
                  />
                )}

                {inputMode === 'voice' && (
                  <div className="border rounded-lg p-3 space-y-3">
                    <p className="text-sm text-muted-foreground">Record your answer as audio. After recording, it is ready immediately—just click Submit Answer.</p>
                    {recordingState === 'recording' && (
                      <p className="text-xs text-red-500">● Recording… {fmtSeconds(recordingSeconds)}</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {recordingState !== 'recording' && !audioBlob ? (
                        <Button type="button" variant="outline" onClick={() => startRecording('voice')} disabled={isSubmitting}>
                          Start Voice Recording
                        </Button>
                      ) : recordingState === 'recording' ? (
                        <Button type="button" variant="destructive" onClick={stopRecording} disabled={isSubmitting}>
                          Stop Recording
                        </Button>
                      ) : null}

                      {!audioBlob && (
                        <label className="inline-flex items-center gap-2 px-3 py-2 text-sm border rounded-md cursor-pointer hover:border-primary">
                          Upload Audio
                          <input type="file" accept="audio/*" className="hidden" onChange={handleAudioFileSelect} />
                        </label>
                      )}

                      {audioBlob && (
                        <>
                          <Button type="button" variant="outline" onClick={() => startRecording('voice')} disabled={isSubmitting || recordingState === 'recording'}>
                            Re-record
                          </Button>
                          <label className="inline-flex items-center gap-2 px-3 py-2 text-sm border rounded-md cursor-pointer hover:border-primary">
                            Replace via Upload
                            <input type="file" accept="audio/*" className="hidden" onChange={handleAudioFileSelect} />
                          </label>
                        </>
                      )}

                      {audioBlob && (
                        <Button type="button" variant="ghost" onClick={() => setAudioBlob(null)} disabled={isSubmitting}>
                          Clear
                        </Button>
                      )}
                      {audioBlob && <span className="text-xs text-green-600 self-center">Audio captured ({Math.round(audioBlob.size / 1024)} KB)</span>}
                    </div>

                    {audioBlob && audioPreviewUrl && (
                      <audio controls className="w-full" src={audioPreviewUrl} />
                    )}

                    {!isMediaSupported && (
                      <p className="text-xs text-muted-foreground">Recording is not supported in this browser. Upload audio file instead.</p>
                    )}
                  </div>
                )}

                {inputMode === 'video' && (
                  <div className="border rounded-lg p-3 space-y-3">
                    <p className="text-sm text-muted-foreground">Record your answer as video. After recording, it is ready immediately—just click Submit Answer.</p>
                    {recordingState === 'recording' && (
                      <p className="text-xs text-red-500">● Recording… {fmtSeconds(recordingSeconds)}</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {recordingState !== 'recording' && !videoBlob ? (
                        <Button type="button" variant="outline" onClick={() => startRecording('video')} disabled={isSubmitting}>
                          Start Video Recording
                        </Button>
                      ) : recordingState === 'recording' ? (
                        <Button type="button" variant="destructive" onClick={stopRecording} disabled={isSubmitting}>
                          Stop Recording
                        </Button>
                      ) : null}

                      {!videoBlob && (
                        <label className="inline-flex items-center gap-2 px-3 py-2 text-sm border rounded-md cursor-pointer hover:border-primary">
                          Upload Video
                          <input type="file" accept="video/*" className="hidden" onChange={handleVideoFileSelect} />
                        </label>
                      )}

                      {videoBlob && (
                        <>
                          <Button type="button" variant="outline" onClick={() => startRecording('video')} disabled={isSubmitting || recordingState === 'recording'}>
                            Re-record
                          </Button>
                          <label className="inline-flex items-center gap-2 px-3 py-2 text-sm border rounded-md cursor-pointer hover:border-primary">
                            Replace via Upload
                            <input type="file" accept="video/*" className="hidden" onChange={handleVideoFileSelect} />
                          </label>
                        </>
                      )}

                      {videoBlob && (
                        <Button type="button" variant="ghost" onClick={() => setVideoBlob(null)} disabled={isSubmitting}>
                          Clear
                        </Button>
                      )}
                      {videoBlob && <span className="text-xs text-green-600 self-center">Video captured ({Math.round(videoBlob.size / 1024)} KB)</span>}
                    </div>

                    {videoBlob && videoPreviewUrl && (
                      <video controls className="w-full rounded-md border" src={videoPreviewUrl} />
                    )}

                    {!isMediaSupported && (
                      <p className="text-xs text-muted-foreground">Recording is not supported in this browser. Upload video file instead.</p>
                    )}
                  </div>
                )}

                <Button
                  onClick={submitAnswer}
                  disabled={
                    isSubmitting ||
                    (inputMode === 'text' && !answer.trim()) ||
                    (inputMode === 'voice' && !audioBlob) ||
                    (inputMode === 'video' && !videoBlob)
                  }
                  className="w-full"
                >
                  {isSubmitting ? 'Evaluating…' : 'Submit Answer'}
                </Button>
              </>
            )}

            {/* AI Feedback panel */}
            {submittedFeedback && (
              <div className="border rounded-lg p-4 space-y-3 bg-background">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">AI Feedback</h3>
                  <ScoreBadge score={submittedFeedback.ai_score} />
                </div>

                {submittedFeedback.ai_feedback && (
                  <p className="text-sm leading-relaxed">{submittedFeedback.ai_feedback}</p>
                )}

                {submittedFeedback.response_text && (
                  <div className="border rounded-md p-2 bg-muted/40">
                    <p className="text-[11px] text-muted-foreground mb-1">
                      Transcript used for evaluation
                      {submittedFeedback.ai_analysis?.input_mode ? ` · Mode: ${submittedFeedback.ai_analysis.input_mode}` : ''}
                      {submittedFeedback.ai_analysis?.transcript_source ? ` · Source: ${submittedFeedback.ai_analysis.transcript_source}` : ''}
                    </p>
                    <p className="text-xs leading-relaxed">{submittedFeedback.response_text}</p>
                  </div>
                )}

                {/* Score breakdown */}
                {(submittedFeedback.content_score != null || submittedFeedback.structure_score != null) && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {([
                      { label: 'Content', val: submittedFeedback.content_score },
                      { label: 'Structure', val: submittedFeedback.structure_score },
                      { label: 'Clarity', val: submittedFeedback.clarity_score },
                      { label: 'Relevance', val: submittedFeedback.relevance_score },
                    ] as { label: string; val: number | null }[]).filter((x) => x.val != null).map((x) => (
                      <div key={x.label} className="flex justify-between border rounded px-2 py-1">
                        <span className="text-muted-foreground">{x.label}</span>
                        <ScoreBadge score={x.val} />
                      </div>
                    ))}
                  </div>
                )}

                {/* Suggestions */}
                {submittedFeedback.ai_analysis?.suggestions?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium mb-1">Suggestions to improve</p>
                    <ul className="list-disc pl-4 text-xs space-y-0.5 text-muted-foreground">
                      {(submittedFeedback.ai_analysis.suggestions as string[]).slice(0, 3).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Sample answer (collapsible) */}
                {submittedFeedback.ai_analysis?.best_answer && (
                  <details className="text-xs">
                    <summary className="cursor-pointer font-medium text-muted-foreground select-none">
                      View sample answer ▸
                    </summary>
                    <p className="mt-2 leading-relaxed border-l-2 border-primary pl-3 text-foreground">
                      {submittedFeedback.ai_analysis.best_answer}
                    </p>
                  </details>
                )}

                <Button onClick={goNextQuestion} className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? 'Loading…' : currentIndex + 1 >= totalQuestions ? 'Finish Session →' : 'Next Question →'}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ── Completed ────────────────────────────────────────────────── */}
        {phase === 'completed' && sessionResult && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-center">Session Complete 🎉</h2>

            {/* Overall score */}
            <div className="border rounded-lg p-6 text-center">
              <div className="text-5xl font-bold mb-1">
                {sessionResult.overall_score != null ? sessionResult.overall_score : '—'}
              </div>
              <div className="text-sm text-muted-foreground">Overall Score / 100</div>
              {sessionResult.overall_score != null && (
                <div className="w-full bg-gray-100 rounded h-2 mt-3">
                  <div
                    className="h-2 rounded bg-primary transition-all"
                    style={{ width: `${sessionResult.overall_score}%` }}
                  />
                </div>
              )}
            </div>

            {/* AI overall feedback */}
            {sessionResult.ai_feedback && (
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">Overall Feedback</h3>
                <p className="text-sm leading-relaxed">{sessionResult.ai_feedback}</p>
              </div>
            )}

            {/* Strengths & Improvements */}
            {(sessionResult.strengths?.length > 0 || sessionResult.improvements?.length > 0) && (
              <div className="grid sm:grid-cols-2 gap-3">
                {sessionResult.strengths?.length > 0 && (
                  <div className="border rounded-lg p-3">
                    <h4 className="font-medium text-green-700 mb-1 text-sm">✓ Strengths</h4>
                    <ul className="text-xs space-y-0.5">
                      {sessionResult.strengths.map((s, i) => (
                        <li key={i} className="text-green-800 capitalize">{normalizeFeedbackPoint(s)}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {sessionResult.improvements?.length > 0 && (
                  <div className="border rounded-lg p-3">
                    <h4 className="font-medium text-orange-700 mb-1 text-sm">↑ Improve</h4>
                    <ul className="text-xs space-y-0.5">
                      {sessionResult.improvements.map((s, i) => (
                        <li key={i} className="text-orange-800 capitalize">{normalizeFeedbackPoint(s)}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <Button variant="outline" onClick={resetToDashboard} className="flex-1">
                Dashboard
              </Button>
              <Button
                onClick={() => { resetToDashboard(); setTimeout(() => setPhase('setup'), 0); }}
                className="flex-1"
              >
                Practice Again
              </Button>
            </div>
          </div>
        )}

        {/* ── Real Final ──────────────────────────────────────────────── */}
        {phase === 'real_final' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-center">Section Complete 🎯</h2>

            <div className="border rounded-lg p-6 text-center">
              <div className="text-xs text-muted-foreground mb-1 capitalize">{selectedRealSection?.replace(/_/g, ' ') ?? 'Result'}</div>
              <div className="text-5xl font-bold mb-1">{realTechnicalResult?.overall_score ?? realHrResult?.overall_score ?? '—'}</div>
              <div className="text-sm text-muted-foreground">Overall Score / 100</div>
            </div>

            {(realTechnicalResult?.ai_feedback || realHrResult?.ai_feedback) && (
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">AI Feedback</h3>
                <p className="text-sm leading-relaxed">{realTechnicalResult?.ai_feedback ?? realHrResult?.ai_feedback}</p>
              </div>
            )}

            <div className="flex gap-3">
              <Button variant="outline" onClick={resetToDashboard} className="flex-1">
                Dashboard
              </Button>
              <Button
                onClick={() => { resetToDashboard(); setTimeout(() => setPhase('real_config'), 0); }}
                className="flex-1"
              >
                Start Another Section
              </Button>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

export default Interview;
