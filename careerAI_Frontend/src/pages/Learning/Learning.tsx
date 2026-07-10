import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Target,
  Clock,
  Award,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Lock,
  Unlock,
  Star,
  Zap,
  Brain,
  BookOpen,
  ArrowRight,
  Rocket
} from 'lucide-react';
import { useLearningPath } from '@/hooks/useLearningPath';
// GeneratePathDialog removed — learning path is generated via career prediction flow
import { LearningPhase } from '@/hooks/useLearningPath';
import { profileService } from '@/services/profile.service';
import { learningService } from '@/services/learning.service';
import { useToast } from '@/hooks/use-toast';
import { LearningConfidence } from '@/components/learning/LearningConfidence';

// Interface for location state from career predictions
interface LocationState {
  acceptedCareer?: string;
  autoGenerate?: boolean;
  profileData?: {
    skills: string[];
    experience_level: string;
  };
  /** Unique timestamp from each accept event. Lets us detect a new accept
   *  even when the user was already on the Learning page (same session). */
  generateId?: number;
}

interface RetentionQuizQuestion {
  id: string;
  topic: string;
  subtopic?: string;
  difficulty: string;
  question_text: string;
  options: Array<{ id: string; text: string }>;
}

interface RetentionQuizState {
  phaseId: string;
  attemptId: string;
  passingScore: number;
  questions: RetentionQuizQuestion[];
}

interface SkillTopItem {
  skill_name: string;
  mastery_score?: number;
}

interface ComprehensiveStatsResponse {
  skills?: {
    top_skills?: SkillTopItem[];
  };
}

interface LearningPhaseExtended extends LearningPhase {
  phase_outcome?: string;
  topics_covered?: string[];
  deadline?: string;
}

interface RetentionQuizStartResponse {
  data?: {
    skip?: boolean;
    attempt_id: string;
    passing_score?: number;
    questions: RetentionQuizQuestion[];
  };
  skip?: boolean;
  attempt_id: string;
  passing_score?: number;
  questions: RetentionQuizQuestion[];
}

const Learning = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const locationState = location.state as LocationState | null;
  // Track the last generateId we processed — prevents double-firing
  // on re-renders but correctly allows a second accept in the same session.
  const lastProcessedGenerateIdRef = useRef<number | null>(null);
  
  const {
    paths,
    activePath,
    activeEnrollment,
    isLoading,
    isGenerating,
    streak,
    pendingInjections,
    hasInitialLoaded,
    generatePath,
  } = useLearningPath();

  // Real skill mastery — populated from /api/learning/stats/comprehensive/
  const [skillMastery, setSkillMastery] = useState<Array<{skill_name: string; mastery_level: number}>>([]);

  useEffect(() => {
    let isMounted = true;

    // Keep initial load lean: only fetch mastery data needed for this page.
    learningService
      .getComprehensiveStats()
      .then((comprehensiveRes) => {
        if (!isMounted) return;
        const skills = (comprehensiveRes as ComprehensiveStatsResponse)?.skills;
        if (skills?.top_skills && Array.isArray(skills.top_skills)) {
          setSkillMastery(
            skills.top_skills.map((s) => ({
              skill_name: s.skill_name,
              mastery_level: Math.round(s.mastery_score ?? 0),
            }))
          );
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setSkillMastery([]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const [autoGenerating, setAutoGenerating] = useState(false);
  const [retentionQuiz, setRetentionQuiz] = useState<RetentionQuizState | null>(null);
  const [retentionAnswers, setRetentionAnswers] = useState<Record<string, string>>({});
  const [retentionSubmitting, setRetentionSubmitting] = useState(false);


  // Auto-generate learning path when coming from accepted career.
  // NOTE: We intentionally do NOT guard on `activePath` here. When the user
  // re-accepts a career we always want a fresh path — the backend drops the old
  // enrollment before creating the new one.
  useEffect(() => {
    const autoGeneratePath = async () => {
      if (
        !hasInitialLoaded ||
        !locationState?.autoGenerate ||
        !locationState?.acceptedCareer ||
        !locationState?.generateId ||
        // Already processed this exact accept event
        lastProcessedGenerateIdRef.current === locationState.generateId
      ) {
        return;
      }
      // Claim this generateId immediately to prevent double-firing
      lastProcessedGenerateIdRef.current = locationState.generateId;
      setAutoGenerating(true);

      try {
        const profile = await profileService.getProfile() as { skills?: Array<string | { skill_name?: string }>; experience_years?: number };
        const skills = profile.skills || [];
        const experienceYears = profile.experience_years || 0;

        let experienceLevel = 'beginner';
        if (experienceYears >= 5) experienceLevel = 'expert';
        else if (experienceYears >= 3) experienceLevel = 'advanced';
        else if (experienceYears >= 1) experienceLevel = 'intermediate';

        toast({
          title: 'Creating Your Learning Path',
          description: `Building your path for ${locationState.acceptedCareer}...`,
        });

        const skillStrings = (skills as Array<string | { skill_name?: string }>).map(
          (s) => (typeof s === 'string' ? s : s?.skill_name ?? '')
        ).filter(Boolean);

        await generatePath({
          targetCareer: locationState.acceptedCareer,
          currentSkills: skillStrings,
          preferredDifficulty: experienceLevel,
          weeklyHours: 10,
          timelineWeeks: 12,
        });

        toast({
          title: 'Learning Path Ready',
          description: 'Your personalized journey has been created.',
        });

        navigate(location.pathname, { replace: true });
      } catch (error) {
        console.error('Auto-generate failed:', error);
        toast({
          title: 'Generation failed',
          description: 'Please go to Career Predictions and try accepting a career again.',
          variant: 'destructive',
        });
      } finally {
        setAutoGenerating(false);
      }
    };

    autoGeneratePath();
  }, [hasInitialLoaded, locationState, generatePath, navigate, location.pathname, toast]);

  const handleOpenPhase = (phase: LearningPhase) => {
    navigate(`/learning/phase/${phase.id}`);
  };

  const handleStartPhase = async (phaseId: string) => {
    try {
      const response = await learningService.startRetentionQuiz(phaseId) as RetentionQuizStartResponse;
      const data = response?.data ?? response;

      if (data?.skip || !data?.questions?.length) {
        navigate(`/learning/phase/${phaseId}`);
        return;
      }

      setRetentionQuiz({
        phaseId,
        attemptId: data.attempt_id,
        passingScore: data.passing_score ?? 70,
        questions: data.questions,
      });
      setRetentionAnswers({});
    } catch (error: unknown) {
      toast({
        title: 'Retention quiz unavailable',
        description: (error as { message?: string })?.message || 'Continuing to phase.',
      });
      navigate(`/learning/phase/${phaseId}`);
    }
  };

  const handleSubmitRetentionQuiz = async () => {
    if (!retentionQuiz) return;

    const unanswered = retentionQuiz.questions.filter((q) => !retentionAnswers[q.id]);
    if (unanswered.length > 0) {
      toast({
        title: 'Answer all questions',
        description: `Please answer ${unanswered.length} remaining question(s).`,
        variant: 'destructive',
      });
      return;
    }

    try {
      setRetentionSubmitting(true);
      const response = await learningService.submitRetentionQuiz(retentionQuiz.phaseId, {
        attempt_id: retentionQuiz.attemptId,
        answers: retentionAnswers,
      }) as { data?: { remedial_injection_added?: boolean; score?: number; passed?: boolean }; remedial_injection_added?: boolean; score?: number; passed?: boolean };
      const data = response?.data ?? response;

      if (data?.remedial_injection_added) {
        toast({
          title: `Quiz Score: ${data?.score ?? 0}%`,
          description: 'Weak topics were added to your current phase as remedial content.',
        });
      } else {
        toast({
          title: `Quiz Score: ${data?.score ?? 0}%`,
          description: data?.passed ? 'Great retention! Moving to current phase.' : 'Moving to phase with no extra remedial topics.',
        });
      }

      const targetPhaseId = retentionQuiz.phaseId;
      setRetentionQuiz(null);
      setRetentionAnswers({});
      navigate(`/learning/phase/${targetPhaseId}`);
    } catch (error: unknown) {
      toast({
        title: 'Could not submit quiz',
        description: (error as { message?: string })?.message || 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setRetentionSubmitting(false);
    }
  };

  // Calculate completion from phase data
  const calculateProgress = () => {
    if (!activePath?.phases) return { completion: 0, mastery: 0 };
    const totalPhases = activePath.phases.length;
    const completedPhases = activePath.phases.filter(p => p.status === 'completed').length;
    const completion = totalPhases > 0 ? (completedPhases / totalPhases) * 100 : 0;
    // Real mastery: average of skill mastery scores if available, else proxy from completion
    const realMastery =
      skillMastery.length > 0
        ? skillMastery.reduce((sum, s) => sum + s.mastery_level, 0) / skillMastery.length
        : completion;
    return { completion, mastery: Math.round(realMastery) };
  };

  const { completion, mastery } = calculateProgress();

  // Get current phase
  const currentPhase = activePath?.phases?.find(p => p.status === 'in_progress') || 
                       activePath?.phases?.find(p => p.status === 'not_started');

  if (isLoading || autoGenerating) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
          {autoGenerating && (
            <div className="text-center">
              <h3 className="font-semibold text-lg mb-2">Building Your Learning Path</h3>
              <p className="text-muted-foreground text-sm">
                Analyzing your profile and creating a personalized roadmap for{' '}
                <span className="font-medium text-primary">{locationState?.acceptedCareer}</span>
              </p>
            </div>
          )}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <>
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header with Context */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">
              Your Learning Journey
            </h1>
            <p className="text-muted-foreground mt-1">
              {activePath 
                ? `Building towards your goal: ${activePath.title}`
                : 'Create a personalized path to your dream career'
              }
            </p>
          </div>
          {activePath && (
            <Badge variant="outline" className="text-sm px-3 py-1">
              <BookOpen className="w-3 h-3 mr-1" />
              Personalized
            </Badge>
          )}
        </motion.div>

        {/* Deadline Enforcement Alerts */}
        {activePath?.phases && (
          <>
            {activePath.phases.map((phase) => {
              const phaseWithDeadline = phase as LearningPhaseExtended;
              if (!phaseWithDeadline.deadline) return null;
              const now = new Date();
              const deadline = new Date(phaseWithDeadline.deadline);
              const isOverdue = deadline < now;
              const daysUntilDeadline = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              
              if (isOverdue && phase.status !== 'completed') {
                return (
                  <motion.div
                    key={phase.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 rounded-lg bg-destructive/10 border border-destructive/30 flex items-start gap-3"
                  >
                    <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-destructive">Deadline Overdue</h4>
                      <p className="text-sm text-destructive/80 mt-0.5">
                        "{phase.title}" was due on {deadline.toLocaleDateString()}. Complete this phase to stay on track.
                      </p>
                    </div>
                  </motion.div>
                );
              } else if (daysUntilDeadline <= 3 && daysUntilDeadline > 0 && phase.status !== 'completed') {
                return (
                  <motion.div
                    key={phase.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-start gap-3"
                  >
                    <Clock className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-orange-600">Deadline Approaching</h4>
                      <p className="text-sm text-orange-600/80 mt-0.5">
                        "{phase.title}" due in {daysUntilDeadline} day{daysUntilDeadline !== 1 ? 's' : ''}. 
                        Start now to complete on time.
                      </p>
                    </div>
                  </motion.div>
                );
              }
              return null;
            })}
          </>
        )}

        {autoGenerating ? (
          /* Generating in progress (redirected from career prediction) */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center min-h-[60vh] text-center"
          >
            <div className="w-24 h-24 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center mx-auto mb-8 animate-pulse">
              <Brain className="w-12 h-12 text-primary" />
            </div>
            <h2 className="text-3xl font-bold mb-3">Building Your Path</h2>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              The AI is analysing your skill gaps and crafting a personalised roadmap for{' '}
              <strong>{locationState?.acceptedCareer}</strong>. This takes about 15 seconds.
            </p>
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </motion.div>
        ) : !activePath ? (
          /* ── LOCKED GATE: must come via career prediction ── */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4"
          >
            {/* Lock icon */}
            <div className="w-24 h-24 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center mx-auto mb-6">
              <Lock className="w-12 h-12 text-primary" />
            </div>

            <h2 className="text-3xl font-bold mb-4">Your Learning Journey Awaits</h2>
            <p className="text-muted-foreground max-w-lg mx-auto mb-10">
              Get a deeply personalised learning path by first predicting your career.
              The AI analyses your skills and builds a roadmap built exclusively for you —
              skipping what you already know and focusing on exactly what you need.
            </p>

            {/* 3 benefit cards */}
            <div className="grid md:grid-cols-3 gap-4 max-w-2xl mx-auto mb-10">
              {[
                {
                  icon: Target,
                  title: 'Skip What You Know',
                  description: 'AI maps your current skills and only teaches what\'s missing.',
                },
                {
                  icon: Rocket,
                  title: 'Phase-by-Phase Clarity',
                  description: 'Each phase has clear objectives: exactly what you can do after completing it.',
                },
                {
                  icon: Award,
                  title: 'Real Resources',
                  description: 'Curated courses, videos and projects from YouTube, Coursera, Udemy and more.',
                },
              ].map((f) => (
                <div key={f.title} className="p-5 rounded-xl bg-card border border-border text-left">
                  <f.icon className="w-7 h-7 text-primary mb-3" />
                  <h3 className="font-semibold text-sm text-foreground mb-1">{f.title}</h3>
                  <p className="text-xs text-muted-foreground">{f.description}</p>
                </div>
              ))}
            </div>

            <Button size="lg" onClick={() => navigate('/predictions')} className="gap-2">
              <Brain className="w-5 h-5" />
              Predict My Career &amp; Unlock My Path
              <ArrowRight className="w-5 h-5" />
            </Button>
            <p className="text-xs text-muted-foreground mt-4">
              Takes 2 minutes. The AI does the rest.
            </p>
          </motion.div>
        ) : (
          /* Active Path - Narrative Dashboard */
          <div className="space-y-6">
            {/* Learning Confidence Dashboard */}
            <LearningConfidence
              overallMastery={mastery}
              completedPhases={activePath.phases?.filter(p => p.status === 'completed').length || 0}
              totalPhases={activePath.phases?.length || 0}
              currentStreak={streak?.current_streak ?? 0}
              skillsMastered={0}
              totalSkills={1}
              careerGoal={(activeEnrollment as { career_goal?: string } | null)?.career_goal ?? activePath.title}
              estimatedTimeToGoal={activePath.estimated_hours ? `${activePath.estimated_hours}h` : undefined}
            />

            {/* Mastery vs Completion - KEY INSIGHT */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid md:grid-cols-2 gap-6"
            >
              {/* Progress Card */}
              <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-primary" />
                      Progress vs Mastery
                    </h3>
                    <Badge variant="outline" className="text-xs">
                      {completion > mastery ? 'Review needed' : 'On track'}
                    </Badge>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-muted-foreground">Completion</span>
                        <span className="text-sm font-medium">{Math.round(completion)}%</span>
                      </div>
                      <Progress value={completion} className="h-3 bg-muted" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <Brain className="w-3 h-3" /> Mastery
                        </span>
                        <span className="text-sm font-medium">{Math.round(mastery)}%</span>
                      </div>
                      <div className="h-3 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            mastery >= 70 ? 'bg-success' : 
                            mastery >= 40 ? 'bg-warning' : 
                            'bg-destructive'
                          }`}
                          style={{ width: `${mastery}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {completion > mastery + 20 && (
                    <p className="text-xs text-warning mt-3 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      You've completed more than you've mastered. Consider reviewing.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Current Phase Focus - SINGLE ACTION */}
              {currentPhase && (
                <Card className="border-2 border-accent/30 bg-accent/5">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-xl bg-accent/10">
                        <BookOpen className="w-6 h-6 text-accent" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-muted-foreground mb-1">Continue with</p>
                        <h3 className="font-semibold text-lg mb-1">{currentPhase.title}</h3>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {currentPhase.description}
                        </p>
                        
                        {/* What you'll be able to do */}
                        <div className="p-3 rounded-lg bg-background mb-3">
                          <p className="text-xs text-muted-foreground mb-1">After this phase, you can:</p>
                          <p className="text-sm font-medium">
                            {currentPhase.skills_covered?.[0] 
                              ? `Confidently work with ${currentPhase.skills_covered[0]}` 
                              : 'Build real-world projects'
                            }
                          </p>
                        </div>

                        <Button 
                          className="w-full" 
                          onClick={() => handleOpenPhase(currentPhase)}
                        >
                          {currentPhase.status === 'in_progress' ? 'Continue' : 'Start Phase'}
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </motion.div>

            {/* Path Overview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-card rounded-2xl border border-border p-6"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-xl font-semibold text-foreground">
                      {activePath.title}
                    </h2>
                    <Badge variant="outline">{activePath.difficulty}</Badge>
                  </div>
                  <p className="text-muted-foreground">{activePath.description}</p>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {activePath.estimated_hours}h total
                  </div>
                  <div className="flex items-center gap-1">
                    <Award className="w-4 h-4" />
                    {activePath.phases?.filter(p => p.status === 'completed').length || 0}/
                    {activePath.phases?.length || 0} Phases
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Phase Roadmap with Narrative */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-4 h-4" />
                <h3 className="font-semibold">Learning Roadmap</h3>
              </div>
              {activePath.phases && activePath.phases.length > 0 ? (
                <div className="space-y-4">
                  {activePath.phases.map((phase, index) => {
                    const isLocked = index > 0 && activePath.phases![index - 1].status !== 'completed';

                    return (
                      <motion.div
                        key={phase.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.04 }}
                        className={`relative rounded-2xl border-2 overflow-hidden transition-all group ${
                          phase.status === 'completed'
                            ? 'bg-success/5 border-success/30'
                            : phase.status === 'in_progress'
                            ? 'bg-primary/5 border-primary/30 shadow-md'
                            : isLocked
                            ? 'bg-muted/50 border-muted opacity-60'
                            : 'bg-card border-border hover:border-primary/50 hover:shadow-sm'
                        }`}
                      >
                        {/* Difficulty color stripe */}
                        <div className={`h-1 w-full ${
                          phase.difficulty === 'beginner' ? 'bg-green-400' :
                          phase.difficulty === 'intermediate' ? 'bg-yellow-400' :
                          phase.difficulty === 'advanced' ? 'bg-orange-400' :
                          phase.difficulty === 'expert' ? 'bg-red-500' : 'bg-primary'
                        }`} />

                        <div className="p-5">
                          <div className="flex items-start gap-4">
                            {/* Phase Number */}
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold shrink-0 ${
                              phase.status === 'completed'
                                ? 'bg-success text-success-foreground'
                                : phase.status === 'in_progress'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted text-muted-foreground'
                            }`}>
                              {phase.status === 'completed' ? (
                                <CheckCircle2 className="w-6 h-6" />
                              ) : isLocked ? (
                                <Lock className="w-5 h-5" />
                              ) : (
                                phase.order
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              {/* Title row */}
                              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                                <h3 className="font-semibold text-base">{phase.title}</h3>
                                {phase.difficulty && (
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${
                                    phase.difficulty === 'beginner' ? 'bg-green-100 text-green-700 border-green-200' :
                                    phase.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                    phase.difficulty === 'advanced' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                                    'bg-red-100 text-red-700 border-red-200'
                                  }`}>
                                    {phase.difficulty}
                                  </span>
                                )}
                                <Badge variant={
                                  phase.status === 'completed' ? 'default' :
                                  phase.status === 'in_progress' ? 'secondary' :
                                  'outline'
                                } className={`text-[10px] ${phase.status === 'completed' ? 'bg-success' : ''}`}>
                                  {phase.status === 'in_progress' ? 'In Progress' : phase.status === 'completed' ? 'Completed' : phase.status === 'not_started' ? 'Not Started' : phase.status}
                                </Badge>
                              </div>

                              <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{phase.description}</p>

                              {/* Phase outcome */}
                              {(phase as LearningPhaseExtended).phase_outcome && (
                                <div className="flex items-start gap-1.5 mb-3 text-xs text-primary/90">
                                  <Zap className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  <span className="font-medium">{(phase as LearningPhaseExtended).phase_outcome}</span>
                                </div>
                              )}

                              {/* Topics covered preview */}
                              {(phase as LearningPhaseExtended).topics_covered?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mb-3">
                                  {((phase as LearningPhaseExtended).topics_covered ?? []).slice(0, 5).map((topic: string) => (
                                    <span key={topic} className="text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground border">
                                      {topic}
                                    </span>
                                  ))}
                                  {((phase as LearningPhaseExtended).topics_covered ?? []).length > 5 && (
                                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                                      +{((phase as LearningPhaseExtended).topics_covered ?? []).length - 5} more
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Skills */}
                              <div className="flex flex-wrap gap-1.5 mb-3">
                                {phase.skills_covered?.slice(0, 6).map(skill => {
                                  const mastery = skillMastery.find(s => s.skill_name === skill);
                                  const level = mastery?.mastery_level || 0;
                                  return (
                                    <Badge
                                      key={skill}
                                      variant="secondary"
                                      className={`text-[10px] ${
                                        level >= 70 ? 'bg-success/10 text-success border-success/30' :
                                        level >= 40 ? 'bg-warning/10 text-warning border-warning/30' :
                                        'bg-muted'
                                      }`}
                                    >
                                      {level >= 70 && <Star className="w-3 h-3 mr-1" />}
                                      {skill}
                                    </Badge>
                                  );
                                })}
                                {(phase.skills_covered?.length ?? 0) > 6 && (
                                  <Badge variant="outline" className="text-[10px]">+{phase.skills_covered!.length - 6} more</Badge>
                                )}
                              </div>

                              {/* Actions */}
                              {!isLocked && phase.status !== 'completed' && (
                                <Button
                                  onClick={() => phase.status === 'in_progress' ? handleOpenPhase(phase) : handleStartPhase(phase.id)}
                                  size="sm"
                                  className="h-8 text-xs"
                                >
                                  {phase.status === 'in_progress' ? 'Continue Phase' : 'Start Phase'}
                                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                                </Button>
                              )}
                              {phase.status === 'completed' && (
                                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => handleOpenPhase(phase)}>
                                  Review Phase
                                </Button>
                              )}
                            </div>

                            {/* Right: hours + stats */}
                            <div className="text-right shrink-0">
                              <p className="text-sm font-semibold">{phase.estimated_hours}h</p>
                              <p className="text-[10px] text-muted-foreground">estimated</p>
                              {(phase as LearningPhaseExtended).topics_covered?.length > 0 && (
                                <p className="text-[10px] text-muted-foreground mt-1">
                                  {(phase as LearningPhaseExtended).topics_covered?.length} topics
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Connection line */}
                        {index < activePath.phases!.length - 1 && (
                          <div className="absolute left-[2.25rem] bottom-0 translate-y-full w-0.5 h-4 bg-border z-10" />
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>No phases found. Try regenerating your learning path.</p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </div>

    </DashboardLayout>

      <Dialog open={!!retentionQuiz} onOpenChange={(open) => { if (!open) setRetentionQuiz(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Quick Retention Quiz</DialogTitle>
            <DialogDescription>
              Before starting this phase, answer these questions from previous phases. Wrong topics will be added as remedial content in the current phase.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {retentionQuiz?.questions.map((question, index) => (
              <Card key={question.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">Q{index + 1}. {question.question_text}</p>
                    <Badge variant="outline" className="text-[10px]">{question.topic}</Badge>
                  </div>
                  <div className="space-y-2">
                    {question.options?.map((option) => {
                      const selected = retentionAnswers[question.id] === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setRetentionAnswers((prev) => ({ ...prev, [question.id]: option.id }))}
                          className={`w-full rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                            selected ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/40'
                          }`}
                        >
                          {option.text}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Passing score: {retentionQuiz?.passingScore ?? 70}%
              </p>
              <Button onClick={handleSubmitRetentionQuiz} disabled={retentionSubmitting}>
                {retentionSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Submit Quiz
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Learning;
