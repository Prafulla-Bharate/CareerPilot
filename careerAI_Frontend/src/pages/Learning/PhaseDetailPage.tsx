import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft,
  BookOpen,
  Youtube,
  Globe,
  Award,
  Target,
  CheckCircle,
  Circle,
  ExternalLink,
  Github,
  Clock,
  Loader2,
  AlertCircle,
  Star,
  Lock,
  Lightbulb,
  Code,
  Upload,
  Play,
  Eye,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Layers,
  Zap,
  MessageSquare,
  CheckSquare,
  Users,
  AlertTriangle,
  TrendingUp,
  Briefcase,
  DollarSign,
  BookMarked,
  BrainCircuit,
  Rocket,
} from 'lucide-react';
import { learningService } from '@/services/learning.service';
import {
  PhaseDetail,
  LearningResource,
  YouTubeVideo,
  ExternalLink as ExternalLinkType,
  Certification,
  DeepDiveTopic,
  DeepDiveProject,
  DeepDiveCertification,
  InterviewQuestion,
} from '@/hooks/useLearningPath';
import { useToast } from '@/hooks/use-toast';

// ── Helpers ──────────────────────────────────────────────────────────────────

const resourceTypeIcon: Record<string, React.ElementType> = {
  course: Award,
  video: Play,
  article: BookOpen,
  tutorial: Lightbulb,
  documentation: BookOpen,
  book: BookOpen,
  project: Code,
  practice: Target,
};

const providerColor: Record<string, string> = {
  youtube: 'bg-red-500/10 text-red-600 border-red-200',
  coursera: 'bg-blue-500/10 text-blue-600 border-blue-200',
  udemy: 'bg-purple-500/10 text-purple-600 border-purple-200',
  github: 'bg-gray-500/10 text-gray-700 border-gray-200',
  medium: 'bg-green-500/10 text-green-600 border-green-200',
  freecodecamp: 'bg-emerald-500/10 text-emerald-600 border-emerald-200',
  pluralsight: 'bg-pink-500/10 text-pink-600 border-pink-200',
};

function formatViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

function difficultyColor(d?: string) {
  if (d === 'beginner') return 'bg-green-100 text-green-700 border-green-200';
  if (d === 'intermediate') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  if (d === 'advanced') return 'bg-orange-100 text-orange-700 border-orange-200';
  if (d === 'expert') return 'bg-red-100 text-red-700 border-red-200';
  return 'bg-muted text-muted-foreground';
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ResourceCard({
  resource,
  onComplete,
}: {
  resource: LearningResource;
  onComplete: (id: string) => void;
}) {
  const Icon = resourceTypeIcon[resource.resource_type] || BookOpen;
  const colorClass = providerColor[resource.provider?.toLowerCase() ?? ''] || 'bg-muted text-muted-foreground border-border';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border p-4 flex items-start gap-4 transition-all ${
        resource.is_completed
          ? 'bg-green-50/60 dark:bg-green-950/20 border-green-300/50'
          : 'bg-card border-border hover:border-primary/40'
      }`}
    >
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
          resource.is_completed ? 'bg-green-100 dark:bg-green-900/40' : 'bg-muted'
        }`}
      >
        <Icon
          className={`w-5 h-5 ${resource.is_completed ? 'text-green-600' : 'text-muted-foreground'}`}
        />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className="font-medium text-sm">{resource.title}</span>
          {resource.is_completed && <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />}
          {resource.is_free ? (
            <Badge className="text-[10px] py-0 px-1.5 bg-green-100 text-green-700 border-green-200">Free</Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] py-0 px-1.5">Paid</Badge>
          )}
        </div>
        {resource.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{resource.description}</p>
        )}
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          {resource.provider && (
            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${colorClass}`}>
              {resource.provider}
            </span>
          )}
          <span className="text-[10px] text-muted-foreground capitalize">{resource.resource_type}</span>
          {resource.duration_minutes > 0 && (
            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" /> {resource.duration_minutes}m
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 shrink-0">
        {resource.effective_url && (
          <Button size="sm" variant="outline" asChild className="h-8 px-3">
            <a href={resource.effective_url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-3.5 h-3.5 mr-1" />
              Open
            </a>
          </Button>
        )}
        {!resource.is_completed && !!resource.id && resource.source !== 'injection' && (
          <Button
            size="sm"
            variant="ghost"
            className="h-8 px-3 text-xs"
            onClick={() => onComplete(resource.id)}
          >
            <Circle className="w-3.5 h-3.5 mr-1" />
            Done
          </Button>
        )}
      </div>
    </motion.div>
  );
}

function YouTubeCard({ video }: { video: YouTubeVideo }) {
  const videoId = video.id || (video as { video_id?: string }).video_id || '';
  const thumbnailUrl =
    video.thumbnail_url ||
    (videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : '');
  const watchUrl = videoId
    ? `https://www.youtube.com/watch?v=${videoId}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(video.title)}`;

  return (
    <motion.a
      href={watchUrl}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.015 }}
      className="group rounded-xl border border-border bg-card overflow-hidden hover:border-red-400/60 transition-all block"
    >
      {/* Thumbnail */}
      <div className="relative w-full aspect-video bg-muted overflow-hidden">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={video.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Youtube className="w-10 h-10 text-red-500 opacity-40" />
          </div>
        )}
        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full bg-black/70 flex items-center justify-center">
            <Play className="w-5 h-5 text-white fill-white ml-0.5" />
          </div>
        </div>
        {/* Duration badge */}
        {video.duration_minutes > 0 && (
          <div className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded">
            {video.duration_minutes}m
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h4 className="font-medium text-sm line-clamp-2 mb-1">{video.title}</h4>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate">{video.channel_title}</span>
          {video.view_count > 0 && (
            <>
              <span>·</span>
              <span className="flex items-center gap-0.5 shrink-0">
                <Eye className="w-3 h-3" />
                {formatViews(video.view_count)}
              </span>
            </>
          )}
        </div>
        {video._query && (
          <div className="mt-1.5">
            <Badge variant="outline" className="text-[10px] py-0 px-1.5">
              {video._query}
            </Badge>
          </div>
        )}
      </div>
    </motion.a>
  );
}

function ExternalLinkCard({ link }: { link: ExternalLinkType }) {
  return (
    <motion.a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ x: 4 }}
      className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:border-primary/40 transition-all group"
    >
      {/* Colored dot */}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
        style={{ backgroundColor: link.color + '20', border: `1px solid ${link.color}40` }}
      >
        <Globe className="w-5 h-5" style={{ color: link.color }} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{link.site}</span>
          <span className="text-muted-foreground text-xs truncate">— {link.topic}</span>
        </div>
        {link.domain && (
          <p className="text-[11px] text-muted-foreground mt-0.5">{link.domain}</p>
        )}
      </div>

      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
    </motion.a>
  );
}

function CertCard({ cert }: { cert: Certification }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-xl border border-border bg-card flex items-start gap-4"
    >
      <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
        <Award className="w-5 h-5 text-amber-600" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className="font-medium text-sm">{cert.name}</span>
          {cert.is_free ? (
            <Badge className="text-[10px] py-0 px-1.5 bg-green-100 text-green-700">Free</Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] py-0 px-1.5">Paid</Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground mb-1">{cert.platform}</p>
        {cert.relevance && (
          <p className="text-xs text-muted-foreground/80 italic line-clamp-2">{cert.relevance}</p>
        )}
      </div>

      <Button size="sm" variant="outline" asChild className="shrink-0 h-8 px-3">
        <a href={cert.url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="w-3.5 h-3.5 mr-1" />
          View
        </a>
      </Button>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

const PhaseDetailPage: React.FC = () => {
  const { phaseId } = useParams<{ phaseId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [phase, setPhase] = useState<PhaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completingResourceId, setCompletingResourceId] = useState<string | null>(null);
  const [submittingProject, setSubmittingProject] = useState(false);
  const [submittingCertificate, setSubmittingCertificate] = useState(false);
  const [expandedTopics, setExpandedTopics] = useState<Set<number>>(new Set());
  const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set());
  const [readinessChecked, setReadinessChecked] = useState<Record<number, boolean>>({});
  const [iqFilter, setIqFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');

  const toggleTopic = (i: number) =>
    setExpandedTopics((prev) => {
      const s = new Set(prev);
      if (s.has(i)) s.delete(i);
      else s.add(i);
      return s;
    });
  const toggleQuestion = (i: number) =>
    setExpandedQuestions((prev) => {
      const s = new Set(prev);
      if (s.has(i)) s.delete(i);
      else s.add(i);
      return s;
    });
  const toggleReadiness = (i: number) =>
    setReadinessChecked((prev) => ({ ...prev, [i]: !prev[i] }));

  // Project submit form
  const [projectForm, setProjectForm] = useState({
    title: '',
    description: '',
    project_url: '',
    live_demo_url: '',
    technologies: '',
    skills_demonstrated: '',
  });

  const [certificateForm, setCertificateForm] = useState({
    course_name: '',
    platform: '',
    certificate_url: '',
    completion_date: '',
    certificate_id: '',
    skills_covered: '',
  });

  const loadPhaseDetail = async (opts?: { refresh?: boolean; silent?: boolean }) => {
    if (!phaseId) return;
    if (!opts?.silent) setLoading(true);
    setError(null);

    try {
      const res = await learningService.getPhaseDetail(phaseId, { refresh: opts?.refresh });
      const data = (res as { data?: PhaseDetail })?.data ?? (res as PhaseDetail);
      setPhase(data);

      if (opts?.refresh) {
        toast({ title: 'Detailed phase refreshed', description: 'Updated deep-dive content loaded.' });
      }
    } catch (err: unknown) {
      setError((err as { message?: string })?.message || 'Failed to load phase details.');
      if (opts?.refresh) {
        toast({ title: 'Refresh failed', description: 'Could not regenerate deep-dive details.', variant: 'destructive' });
      }
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadPhaseDetail();
  }, [phaseId]);

  const handleCompleteResource = async (resourceId: string) => {
    if (!resourceId) {
      toast({ title: 'Error', description: 'This resource cannot be marked complete yet.', variant: 'destructive' });
      return;
    }
    setCompletingResourceId(resourceId);
    try {
      await learningService.updateResourceProgress(resourceId, { status: 'completed' });
      // Optimistically update local phase state
      setPhase((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          resources: prev.resources?.map((r) =>
            r.id === resourceId ? { ...r, is_completed: true } : r
          ),
          deep_dive_resources: prev.deep_dive_resources?.map((r) =>
            r.id === resourceId ? { ...r, is_completed: true } : r
          ),
        };
      });
      toast({ title: 'Resource completed!', description: 'Keep going 💪' });
    } catch {
      toast({ title: 'Error', description: 'Could not mark resource complete.', variant: 'destructive' });
    } finally {
      setCompletingResourceId(null);
    }
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phase) return;
    setSubmittingProject(true);
    try {
      await learningService.submitProject({
        title: projectForm.title,
        description: projectForm.description,
        project_url: projectForm.project_url,
        live_demo_url: projectForm.live_demo_url || undefined,
        phase_id: phase.id,
        technologies: projectForm.technologies
          ? projectForm.technologies.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        skills_demonstrated: projectForm.skills_demonstrated
          ? projectForm.skills_demonstrated.split(',').map((s) => s.trim()).filter(Boolean)
          : phase.skills_covered || [],
      });
      toast({
        title: 'Project Submitted',
        description: 'AI review is in progress. You\'ll be notified with feedback.',
      });
      setProjectForm({ title: '', description: '', project_url: '', live_demo_url: '', technologies: '', skills_demonstrated: '' });
    } catch {
      toast({ title: 'Submit failed', description: 'Could not submit project.', variant: 'destructive' });
    } finally {
      setSubmittingProject(false);
    }
  };

  const handleCertificateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phase) return;

    setSubmittingCertificate(true);
    try {
      const parsedSkills = certificateForm.skills_covered
        ? certificateForm.skills_covered.split(',').map((s) => s.trim()).filter(Boolean)
        : phase.skills_covered || [];

      await learningService.submitCertificate({
        course_name: certificateForm.course_name,
        platform: certificateForm.platform,
        certificate_url: certificateForm.certificate_url || undefined,
        completion_date: certificateForm.completion_date || undefined,
        certificate_id: certificateForm.certificate_id || undefined,
        skills_covered: parsedSkills,
      });

      toast({
        title: 'Certificate Submitted',
        description: 'Verification has started. You can track status in Progress.',
      });

      setCertificateForm({
        course_name: '',
        platform: '',
        certificate_url: '',
        completion_date: '',
        certificate_id: '',
        skills_covered: '',
      });
    } catch {
      toast({
        title: 'Submit failed',
        description: 'Could not submit certificate.',
        variant: 'destructive',
      });
    } finally {
      setSubmittingCertificate(false);
    }
  };

  // Derived stats
  const totalResources = phase?.resources?.length ?? 0;
  const completedResources = phase?.resources?.filter((r) => r.is_completed).length ?? 0;
  const curatedResources = phase?.resources?.filter((r) => r.source !== 'deep_dive') ?? [];
  const progressPct = totalResources > 0 ? Math.round((completedResources / totalResources) * 100) : 0;
  const allResourcesDone = totalResources > 0 && completedResources === totalResources;

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted-foreground text-sm">Loading phase resources, YouTube tutorials & external links…</p>
        </div>
      </DashboardLayout>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error || !phase) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
          <AlertCircle className="w-10 h-10 text-destructive" />
          <p className="text-destructive font-medium">{error || 'Phase not found.'}</p>
          <Button variant="outline" onClick={() => navigate('/learning')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Learning
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">

        {/* ── Top navigation ── */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/learning')}>
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Learning Path
          </Button>
          <span className="text-muted-foreground text-sm">/</span>
          <span className="text-sm font-medium truncate">{phase.path_title}</span>
        </div>

        {/* ── Phase header ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-gradient-to-br from-card to-primary/5 p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center gap-3">
            <Badge className={difficultyColor(phase.difficulty)}>
              {phase.difficulty}
            </Badge>
            <Badge
              variant={
                phase.status === 'completed' ? 'default' :
                phase.status === 'in_progress' ? 'secondary' : 'outline'
              }
              className={phase.status === 'completed' ? 'bg-green-600' : ''}
            >
              {phase.status === 'in_progress' ? 'In Progress' : phase.status ?? 'Not Started'}
            </Badge>
            <span className="text-sm text-muted-foreground flex items-center gap-1 ml-auto">
              <Clock className="w-4 h-4" />
              {phase.estimated_hours}h estimated
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-display font-bold">{phase.title}</h1>
            {phase.description && (
              <p className="text-muted-foreground mt-1">{phase.description}</p>
            )}
          </div>

          {/* Skills */}
          <div className="flex flex-wrap gap-2">
            {phase.skills_covered?.map((skill) => (
              <Badge key={skill} variant="secondary">
                {skill}
              </Badge>
            ))}
          </div>

          {/* Progress bar */}
          {totalResources > 0 && (
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-muted-foreground">Resources completed</span>
                <span className="font-medium">{completedResources} / {totalResources}</span>
              </div>
              <Progress value={progressPct} className="h-2.5" />
            </div>
          )}
        </motion.div>

        {/* ── Deep-dive generating banner ── */}
        {phase.deep_dive?.is_generating && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl border border-primary/30 bg-primary/5"
          >
            <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
            <p className="text-sm text-primary font-medium">
              AI is generating deep-dive content for this phase — topics, projects, interview questions &amp; more will appear shortly.
            </p>
          </motion.div>
        )}

        {/* ── Main Tabs ── */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="flex w-full h-auto gap-1 flex-wrap">
            <TabsTrigger value="overview" className="text-xs py-2 flex-1">
              <Layers className="w-3.5 h-3.5 mr-1" />Overview
            </TabsTrigger>
            <TabsTrigger value="topics" className="text-xs py-2 flex-1">
              <BrainCircuit className="w-3.5 h-3.5 mr-1" />Topics
              {(phase.deep_dive?.topics?.length ?? 0) > 0 && (
                <span className="ml-1 text-[10px] opacity-70">({phase.deep_dive!.topics!.length})</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="resources" className="text-xs py-2 flex-1">
              <BookOpen className="w-3.5 h-3.5 mr-1" />Resources
              {totalResources > 0 && (
                <span className="ml-1 text-[10px] opacity-70">({completedResources}/{totalResources})</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="projects" className="text-xs py-2 flex-1">
              <Rocket className="w-3.5 h-3.5 mr-1" />Projects
            </TabsTrigger>
            <TabsTrigger value="certs" className="text-xs py-2 flex-1">
              <Award className="w-3.5 h-3.5 mr-1" />Certifications
            </TabsTrigger>
            <TabsTrigger value="interview" className="text-xs py-2 flex-1">
              <MessageSquare className="w-3.5 h-3.5 mr-1" />Interview Prep
            </TabsTrigger>
            <TabsTrigger value="readiness" className="text-xs py-2 flex-1">
              <CheckSquare className="w-3.5 h-3.5 mr-1" />Readiness
            </TabsTrigger>
          </TabsList>

          {/* ══ TAB 1 · OVERVIEW ══ */}
          <TabsContent value="overview" className="space-y-4">
            {/* Phase outcome */}
            {phase.phase_outcome && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20">
                <Zap className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-0.5">Phase Outcome</p>
                  <p className="text-sm">{phase.phase_outcome}</p>
                </div>
              </div>
            )}

            {/* Deep-dive overview */}
            {phase.deep_dive?.overview && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5 text-primary" />
                    What you'll learn in this phase
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{phase.deep_dive.overview}</p>
                </CardContent>
              </Card>
            )}

            {/* Learning objectives */}
            {phase.learning_objectives && phase.learning_objectives.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Target className="w-5 h-5 text-primary" />
                    After this phase you'll be able to…
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {phase.learning_objectives.map((obj, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-start gap-3 p-3 rounded-lg bg-primary/5 border border-primary/15"
                    >
                      <CheckCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span className="text-sm">{obj}</span>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Prerequisites */}
            {phase.prerequisite_skills && phase.prerequisite_skills.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Lock className="w-5 h-5 text-amber-500" />
                    Prerequisites — you need these first
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {phase.prerequisite_skills.map((skill) => (
                      <Badge key={skill} variant="outline" className="border-amber-300 text-amber-700">{skill}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Skills grid */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500" />
                  Skills you'll master
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {phase.skills_covered?.map((skill) => (
                    <Badge key={skill} className="bg-primary/10 text-primary border-primary/30">{skill}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Real world applications */}
            {phase.deep_dive?.real_world_applications && phase.deep_dive.real_world_applications.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-indigo-500" />
                    Real-world applications
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {phase.deep_dive.real_world_applications.map((app, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/50">
                      <TrendingUp className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <span>{app}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Common mistakes */}
            {phase.deep_dive?.common_mistakes && phase.deep_dive.common_mistakes.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-orange-500" />
                    Common mistakes to avoid
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {phase.deep_dive.common_mistakes.map((m, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm p-3 rounded-lg bg-orange-50/60 dark:bg-orange-950/20 border border-orange-200/50">
                      <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>{m}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Next phase preview */}
            {phase.deep_dive?.next_phase_preview && (
              <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-muted/40">
                <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">Up Next</p>
                  <p className="text-sm">{phase.deep_dive.next_phase_preview}</p>
                </div>
              </div>
            )}

            {/* Quick stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Resources', value: totalResources, icon: BookOpen },
                { label: 'Videos', value: phase.youtube_videos?.length ?? 0, icon: Youtube },
                { label: 'Projects', value: phase.deep_dive?.projects?.length ?? 0, icon: Rocket },
                { label: 'Certifications', value: phase.certifications?.length ?? 0, icon: Award },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="p-4 rounded-xl border border-border bg-card text-center">
                  <Icon className="w-5 h-5 mx-auto mb-1.5 text-muted-foreground" />
                  <p className="text-2xl font-bold text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* ══ TAB 2 · CORE TOPICS ══ */}
          <TabsContent value="topics" className="space-y-3">
            {phase.deep_dive?.topics && phase.deep_dive.topics.length > 0 ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {phase.deep_dive.topics.length} core topics — click to expand subtopics and study guidance.
                </p>
                {phase.deep_dive.topics.map((topic: DeepDiveTopic, i: number) => {
                  const isOpen = expandedTopics.has(i);
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="rounded-xl border border-border bg-card overflow-hidden"
                    >
                      {/* Header (clickable) */}
                      <button
                        className="w-full flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors text-left"
                        onClick={() => toggleTopic(i)}
                      >
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 font-bold text-sm text-primary">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm">{topic.title}</span>
                            {topic.difficulty && (
                              <Badge className={`text-[10px] py-0 px-1.5 ${difficultyColor(topic.difficulty)}`}>
                                {topic.difficulty}
                              </Badge>
                            )}
                            {topic.estimated_hours && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                <Clock className="w-3 h-3" />{topic.estimated_hours}h
                              </span>
                            )}
                          </div>
                          {!isOpen && topic.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{topic.description}</p>
                          )}
                        </div>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
                      </button>

                      {/* Expanded content */}
                      {isOpen && (
                        <div className="px-4 pb-4 space-y-4 border-t border-border">
                          {topic.description && (
                            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{topic.description}</p>
                          )}
                          {topic.why_important && (
                            <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-50/60 dark:bg-yellow-950/20 border border-yellow-200/50">
                              <Lightbulb className="w-4 h-4 text-yellow-600 shrink-0 mt-0.5" />
                              <div>
                                <p className="text-xs font-semibold text-yellow-700 dark:text-yellow-400 mb-0.5">Why this matters</p>
                                <p className="text-xs text-muted-foreground">{topic.why_important}</p>
                              </div>
                            </div>
                          )}
                          {topic.subtopics && topic.subtopics.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Subtopics to cover</p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {topic.subtopics.map((sub, j) => (
                                  <div key={j} className="flex items-center gap-2 text-sm p-2 rounded-lg bg-muted/50">
                                    <Code className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span className="text-xs">{sub}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </>
            ) : (
              <div className="text-center py-16 text-muted-foreground">
                <BrainCircuit className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-medium">Topics loading…</p>
                <p className="text-sm mt-1 max-w-xs mx-auto opacity-70">
                  {phase.deep_dive?.is_generating
                    ? 'AI is generating detailed topics right now. Refresh in a few seconds.'
                    : 'Click this phase card from Learning to trigger deep-dive generation.'}
                </p>
              </div>
            )}
          </TabsContent>

          {/* ══ TAB 3 · RESOURCES ══ */}
          <TabsContent value="resources" className="space-y-6">
            {/* ── AI-generated resources (video courses / articles / books) ── */}
            {phase.deep_dive_resources && phase.deep_dive_resources.length > 0 && (() => {
              const videos = phase.deep_dive_resources.filter(r => r.resource_type === 'video' || r.resource_type === 'course');
              const articles = phase.deep_dive_resources.filter(r => r.resource_type === 'article' || r.resource_type === 'documentation' || r.resource_type === 'tutorial');
              const books = phase.deep_dive_resources.filter(r => r.resource_type === 'book');
              return (
                <div className="space-y-5">
                  {videos.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Play className="w-4 h-4 text-red-500" />Video Courses
                      </h3>
                      {videos.map((r, i) => (
                        <ResourceCard key={`dd-v-${i}`} resource={r} onComplete={handleCompleteResource} />
                      ))}
                    </div>
                  )}
                  {articles.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-blue-500" />Articles &amp; Documentation
                      </h3>
                      {articles.map((r, i) => (
                        <ResourceCard key={`dd-a-${i}`} resource={r} onComplete={handleCompleteResource} />
                      ))}
                    </div>
                  )}
                  {books.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <BookMarked className="w-4 h-4 text-purple-500" />Books
                      </h3>
                      {books.map((r, i) => (
                        <ResourceCard key={`dd-b-${i}`} resource={r} onComplete={handleCompleteResource} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ── Curated DB resources ── */}
            {curatedResources.length > 0 && (
              <div className="space-y-3">
                {(phase.deep_dive_resources?.length ?? 0) > 0 && (
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-muted-foreground" />Curated Resources
                  </h3>
                )}
                {allResourcesDone && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-4 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-300/50 flex items-center gap-3"
                  >
                    <CheckCircle className="w-6 h-6 text-green-600 shrink-0" />
                    <div>
                      <p className="font-semibold text-green-800 dark:text-green-300">All resources completed!</p>
                      <p className="text-sm text-green-600 dark:text-green-400">You're ready for projects and certifications.</p>
                    </div>
                  </motion.div>
                )}
                {curatedResources.map((resource) => (
                  <div key={resource.id} className="relative">
                    {completingResourceId === resource.id && (
                      <div className="absolute inset-0 rounded-xl bg-background/60 flex items-center justify-center z-10">
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      </div>
                    )}
                    <ResourceCard resource={resource} onComplete={handleCompleteResource} />
                  </div>
                ))}
              </div>
            )}

            {/* ── YouTube videos ── */}
            {phase.youtube_videos && phase.youtube_videos.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Youtube className="w-4 h-4 text-red-500" />YouTube Tutorials
                  <span className="text-[10px] font-normal text-muted-foreground">({phase.youtube_videos.length} videos)</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {phase.youtube_videos.map((video, i) => (
                    <YouTubeCard key={video.id || i} video={video} />
                  ))}
                </div>
              </div>
            )}

            {/* ── External tutorials ── */}
            {phase.external_links && phase.external_links.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-500" />Recommended Tutorials &amp; Sites
                </h3>
                {(() => {
                  const grouped = phase.external_links!.reduce<Record<string, ExternalLinkType[]>>(
                    (acc, link) => { (acc[link.site] = acc[link.site] || []).push(link); return acc; }, {}
                  );
                  return Object.entries(grouped).map(([site, links]) => (
                    <div key={site} className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground px-1">{site}</h4>
                      {links.map((link, i) => <ExternalLinkCard key={i} link={link} />)}
                    </div>
                  ));
                })()}
              </div>
            )}

            {/* Empty state */}
            {(phase.resources?.length ?? 0) === 0 && (phase.deep_dive_resources?.length ?? 0) === 0 && (phase.youtube_videos?.length ?? 0) === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium text-sm">Resources are being generated…</p>
                <p className="text-xs mt-1 opacity-70">Deep-dive resource generation may take a moment.</p>
              </div>
            )}
          </TabsContent>

          {/* ══ TAB 4 · PROJECTS ══ */}
          <TabsContent value="projects" className="space-y-5">
            {/* AI deep-dive projects */}
            {phase.deep_dive?.projects && phase.deep_dive.projects.length > 0 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  3 hands-on projects — build all three to demonstrate mastery at every level.
                </p>
                {phase.deep_dive.projects.map((proj: DeepDiveProject, i: number) => {
                  const diffBg = proj.difficulty === 'beginner'
                    ? 'border-green-300 bg-green-50/40 dark:bg-green-950/20'
                    : proj.difficulty === 'intermediate'
                    ? 'border-yellow-300 bg-yellow-50/40 dark:bg-yellow-950/20'
                    : 'border-red-300 bg-red-50/40 dark:bg-red-950/20';
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className={`rounded-xl border-2 p-5 space-y-4 ${diffBg}`}
                    >
                      <div className="flex items-start gap-3">
                        <Badge className={`shrink-0 capitalize ${difficultyColor(proj.difficulty)}`}>{proj.difficulty}</Badge>
                        <div className="flex-1">
                          <h3 className="font-bold text-base">{proj.title}</h3>
                          {proj.estimated_hours && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />{proj.estimated_hours}h estimated
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-muted-foreground leading-relaxed">{proj.description}</p>

                      {proj.real_world_relevance && (
                        <div className="flex items-start gap-2 p-3 rounded-lg bg-white/60 dark:bg-background/40">
                          <Briefcase className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                          <p className="text-xs text-muted-foreground">{proj.real_world_relevance}</p>
                        </div>
                      )}

                      {proj.deliverables && proj.deliverables.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold mb-2">Deliverables</p>
                          <ul className="space-y-1.5">
                            {proj.deliverables.map((d, j) => (
                              <li key={j} className="flex items-start gap-2 text-sm">
                                <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                                {d}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {proj.skills_demonstrated && proj.skills_demonstrated.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold mb-2">Proves mastery of</p>
                          <div className="flex flex-wrap gap-1.5">
                            {proj.skills_demonstrated.map((s) => (
                              <Badge key={s} variant="secondary" className="text-[10px]">{s}</Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        {proj.dataset_or_api && (
                          <Badge variant="outline" className="text-xs gap-1">
                            <Code className="w-3 h-3" />{proj.dataset_or_api}
                          </Badge>
                        )}
                        {proj.github_search_query && (
                          <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                            <a
                              href={`https://github.com/search?q=${encodeURIComponent(proj.github_search_query)}&type=repositories`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Github className="w-3.5 h-3.5 mr-1" />Find reference projects
                            </a>
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Capstone project from DB */}
            {phase.capstone_project?.title && (
              <Card className="border-2 border-primary/30 bg-primary/5">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Target className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{phase.capstone_project.title}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Phase capstone · ~{phase.capstone_project.estimated_hours ?? 8}h
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">{phase.capstone_project.description}</p>
                  {phase.capstone_project.deliverables?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-2">Deliverables</h4>
                      <ul className="space-y-1.5">
                        {phase.capstone_project.deliverables.map((d, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm">
                            <ChevronRight className="w-4 h-4 text-primary shrink-0 mt-0.5" />{d}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {phase.capstone_project.skills_demonstrated?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {phase.capstone_project.skills_demonstrated.map((s) => (
                        <Badge key={s} className="bg-primary/10 text-primary border-primary/30">{s}</Badge>
                      ))}
                    </div>
                  )}
                  {phase.capstone_project.github_url && (
                    <Button variant="outline" asChild className="gap-2">
                      <a href={phase.capstone_project.github_url} target="_blank" rel="noopener noreferrer">
                        <Github className="w-4 h-4" />Reference projects on GitHub<ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Submit form */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Upload className="w-5 h-5 text-primary" />Submit Your Project for AI Review
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-4 p-3 rounded-lg bg-primary/5 border border-primary/15">
                  Submit your GitHub link. Our AI will review the code, give a score, and provide detailed feedback via notification.
                </p>
                <form onSubmit={handleProjectSubmit} className="space-y-3">
                  <input
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="Project title *"
                    value={projectForm.title}
                    onChange={(e) => setProjectForm((f) => ({ ...f, title: e.target.value }))}
                    required
                  />
                  <textarea
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                    placeholder="Brief description of what you built *"
                    rows={3}
                    value={projectForm.description}
                    onChange={(e) => setProjectForm((f) => ({ ...f, description: e.target.value }))}
                    required
                  />
                  <input
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="GitHub repository URL *"
                    type="url"
                    value={projectForm.project_url}
                    onChange={(e) => setProjectForm((f) => ({ ...f, project_url: e.target.value }))}
                    required
                  />
                  <input
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="Live demo URL (optional)"
                    type="url"
                    value={projectForm.live_demo_url}
                    onChange={(e) => setProjectForm((f) => ({ ...f, live_demo_url: e.target.value }))}
                  />
                  <input
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="Technologies used (comma-separated)"
                    value={projectForm.technologies}
                    onChange={(e) => setProjectForm((f) => ({ ...f, technologies: e.target.value }))}
                  />
                  <Button type="submit" className="w-full gap-2" disabled={submittingProject}>
                    {submittingProject ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    Submit for AI Review
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Empty state */}
            {!phase.capstone_project?.title && (!phase.deep_dive?.projects || phase.deep_dive.projects.length === 0) && (
              <div className="text-center py-12 text-muted-foreground">
                <Rocket className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium text-sm">Projects are being generated…</p>
              </div>
            )}
          </TabsContent>

          {/* ══ TAB 5 · CERTIFICATIONS ══ */}
          <TabsContent value="certs" className="space-y-4">
            {/* Deep-dive certs */}
            {phase.deep_dive?.certifications && phase.deep_dive.certifications.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Recommended certifications after completing this phase — validates your skills externally.</p>
                {phase.deep_dive.certifications.map((cert: DeepDiveCertification, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="p-4 rounded-xl border border-border bg-card space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5 text-amber-600" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm">{cert.name}</span>
                          {cert.is_free ? (
                            <Badge className="text-[10px] py-0 px-1.5 bg-green-100 text-green-700">Free</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                              {cert.estimated_cost_usd ? `$${cert.estimated_cost_usd}` : 'Paid'}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{cert.platform}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      {cert.time_to_complete_weeks && (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-3.5 h-3.5" />{cert.time_to_complete_weeks}w to complete
                        </div>
                      )}
                      {cert.industry_value && (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <TrendingUp className="w-3.5 h-3.5" />{cert.industry_value}
                        </div>
                      )}
                      {cert.prerequisite && (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Lock className="w-3.5 h-3.5" />{cert.prerequisite}
                        </div>
                      )}
                    </div>

                    {(cert.url || cert.search_query) && (
                      <Button size="sm" variant="outline" asChild className="h-8">
                        <a
                          href={cert.url || `https://www.google.com/search?q=${encodeURIComponent(cert.search_query || cert.name)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="w-3.5 h-3.5 mr-1" />View Certification
                        </a>
                      </Button>
                    )}
                  </motion.div>
                ))}
              </div>
            )}

            {/* DB certifications */}
            {phase.certifications && phase.certifications.length > 0 && (
              <div className="space-y-3">
                {(phase.deep_dive?.certifications?.length ?? 0) > 0 && (
                  <h3 className="text-sm font-semibold text-muted-foreground">Additional Recommendations</h3>
                )}
                {phase.certifications.map((cert, i) => <CertCard key={i} cert={cert} />)}
              </div>
            )}

            {/* Certificate upload */}
            <Card className="mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Upload className="w-5 h-5 text-primary" />Already earned a certificate?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-4 p-3 rounded-lg bg-primary/5 border border-primary/15">
                  Submit a course or certification you completed for this phase. Verified certificates count toward your skill mastery score.
                </p>

                <form onSubmit={handleCertificateSubmit} className="space-y-3">
                  <input
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="Course or certificate name *"
                    value={certificateForm.course_name}
                    onChange={(e) => setCertificateForm((f) => ({ ...f, course_name: e.target.value }))}
                    required
                  />
                  <input
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="Platform (Coursera, Udemy, Google, AWS...) *"
                    value={certificateForm.platform}
                    onChange={(e) => setCertificateForm((f) => ({ ...f, platform: e.target.value }))}
                    required
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                      placeholder="Certificate URL"
                      type="url"
                      value={certificateForm.certificate_url}
                      onChange={(e) => setCertificateForm((f) => ({ ...f, certificate_url: e.target.value }))}
                    />
                    <input
                      className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                      type="date"
                      value={certificateForm.completion_date}
                      onChange={(e) => setCertificateForm((f) => ({ ...f, completion_date: e.target.value }))}
                    />
                  </div>
                  <input
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="Certificate ID or credential ID (optional)"
                    value={certificateForm.certificate_id}
                    onChange={(e) => setCertificateForm((f) => ({ ...f, certificate_id: e.target.value }))}
                  />
                  <input
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder={`Skills covered (comma-separated, default: ${phase.skills_covered?.slice(0, 4).join(', ') || 'phase skills'})`}
                    value={certificateForm.skills_covered}
                    onChange={(e) => setCertificateForm((f) => ({ ...f, skills_covered: e.target.value }))}
                  />

                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button type="submit" className="gap-2" disabled={submittingCertificate}>
                      {submittingCertificate ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      Submit Certificate
                    </Button>
                    <Button type="button" variant="outline" onClick={() => navigate('/progress')} className="gap-2">
                      <Award className="w-4 h-4" />View Progress Status
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {!phase.certifications?.length && !phase.deep_dive?.certifications?.length && (
              <div className="text-center py-12 text-muted-foreground">
                <Award className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Certification recommendations are being generated…</p>
              </div>
            )}
          </TabsContent>

          {/* ══ TAB 6 · INTERVIEW PREP ══ */}
          <TabsContent value="interview" className="space-y-4">
            {(() => {
              const allIQs: InterviewQuestion[] = [
                ...(phase.interview_questions ?? []),
                ...(phase.deep_dive?.interview_questions ?? []),
              ];
              const filtered = iqFilter === 'all' ? allIQs : allIQs.filter(q => q.difficulty === iqFilter);

              return allIQs.length > 0 ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm text-muted-foreground mr-auto">
                      {allIQs.length} interview questions — study these before job applications.
                    </p>
                    <div className="flex gap-1">
                      {(['all', 'easy', 'medium', 'hard'] as const).map((f) => (
                        <Button
                          key={f}
                          size="sm"
                          variant={iqFilter === f ? 'default' : 'outline'}
                          className="h-7 text-xs capitalize px-3"
                          onClick={() => setIqFilter(f)}
                        >
                          {f}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {filtered.map((q: InterviewQuestion, i: number) => {
                      const isOpen = expandedQuestions.has(i);
                      const diffColor =
                        q.difficulty === 'easy' ? 'bg-green-100 text-green-700 border-green-200' :
                        q.difficulty === 'hard' ? 'bg-red-100 text-red-700 border-red-200' :
                        'bg-yellow-100 text-yellow-700 border-yellow-200';
                      return (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.03 }}
                          className="rounded-xl border border-border bg-card overflow-hidden"
                        >
                          <button
                            className="w-full flex items-start gap-3 p-4 hover:bg-muted/30 transition-colors text-left"
                            onClick={() => toggleQuestion(i)}
                          >
                            <MessageSquare className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium leading-snug">{q.question}</p>
                              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                {q.difficulty && (
                                  <Badge className={`text-[10px] py-0 px-1.5 ${diffColor}`}>{q.difficulty}</Badge>
                                )}
                                {q.category && (
                                  <Badge variant="secondary" className="text-[10px] py-0 px-1.5">{q.category}</Badge>
                                )}
                              </div>
                            </div>
                            {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />}
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-4 space-y-3 border-t border-border">
                              <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/15">
                                <p className="text-xs font-semibold text-primary mb-1">Model Answer</p>
                                <p className="text-sm text-muted-foreground leading-relaxed">{q.answer}</p>
                              </div>
                              {q.follow_up && (
                                <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50">
                                  <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                                  <div>
                                    <p className="text-xs font-semibold text-muted-foreground mb-0.5">Follow-up question</p>
                                    <p className="text-xs text-muted-foreground">{q.follow_up}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="text-center py-16 text-muted-foreground">
                  <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">Interview questions are being generated…</p>
                  <p className="text-sm mt-1 opacity-70 max-w-xs mx-auto">
                    {phase.deep_dive?.is_generating
                      ? 'AI generation in progress — refresh shortly.'
                      : 'Visit this phase to trigger deep-dive generation.'}
                  </p>
                </div>
              );
            })()}
          </TabsContent>

          {/* ══ TAB 7 · READINESS ══ */}
          <TabsContent value="readiness" className="space-y-5">
            {(() => {
              const allChecks: string[] = [
                ...(phase.readiness_checklist ?? []),
                ...(phase.deep_dive?.readiness_checklist ?? []),
              ].filter((v, idx, self) => self.indexOf(v) === idx);
              const totalChecks = allChecks.length;
              const checkedCount = Object.values(readinessChecked).filter(Boolean).length;
              const pct = totalChecks > 0 ? Math.round((checkedCount / totalChecks) * 100) : 0;

              return (
                <>
                  {totalChecks > 0 && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2">
                          <CheckSquare className="w-5 h-5 text-primary" />
                          Phase Readiness Checklist
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Progress */}
                        <div>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="text-muted-foreground">Progress</span>
                            <span className="font-medium">{checkedCount} / {totalChecks}</span>
                          </div>
                          <Progress value={pct} className="h-2.5" />
                          {pct === 100 && (
                            <motion.p
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="text-xs text-green-600 font-semibold mt-1.5 text-center"
                            >
                              🎉 You're ready to move to the next phase!
                            </motion.p>
                          )}
                        </div>
                        {/* Checklist items */}
                        <div className="space-y-2">
                          {allChecks.map((item, i) => (
                            <button
                              key={i}
                              onClick={() => toggleReadiness(i)}
                              className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${
                                readinessChecked[i]
                                  ? 'bg-green-50/60 dark:bg-green-950/20 border-green-300/50'
                                  : 'bg-card border-border hover:border-primary/40'
                              }`}
                            >
                              {readinessChecked[i] ? (
                                <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                              )}
                              <span className={`text-sm ${readinessChecked[i] ? 'line-through text-muted-foreground' : ''}`}>
                                {item}
                              </span>
                            </button>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* YouTube fallback search */}
                  {(phase.youtube_videos?.length ?? 0) === 0 && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Youtube className="w-5 h-5 text-red-500" />YouTube — Quick Search
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {phase.skills_covered?.slice(0, 5).map((skill) => (
                            <Button key={skill} variant="outline" size="sm" asChild>
                              <a
                                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(skill + ' tutorial')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Youtube className="w-3.5 h-3.5 mr-1.5 text-red-500" />{skill}
                              </a>
                            </Button>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* External links */}
                  {phase.external_links && phase.external_links.length > 0 && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Globe className="w-5 h-5 text-blue-500" />Practice &amp; References
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {phase.external_links.slice(0, 8).map((link, i) => (
                          <ExternalLinkCard key={i} link={link} />
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {totalChecks === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                      <CheckSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p className="font-medium text-sm">Readiness checklist is being generated…</p>
                    </div>
                  )}
                </>
              );
            })()}
          </TabsContent>

        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default PhaseDetailPage;
