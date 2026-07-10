import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Code,
  ExternalLink,
  Loader2,
  Target,
  TrendingUp,
} from 'lucide-react';

import DashboardLayout from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { learningService } from '@/services/learning.service';

interface LearningPhaseSummary {
  id: string;
  title: string;
  order: number;
  estimated_hours: number;
  difficulty: string;
  resources_count: number;
}

interface LearningPathSummary {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  short_description?: string | null;
  difficulty?: string;
  category?: string;
  estimated_hours?: number;
  phases?: LearningPhaseSummary[];
}

interface EnrollmentProgress {
  id: string;
  learning_path: LearningPathSummary;
  career_goal?: string;
  status: string;
  progress_percentage: number;
  completed_phases: string[];
  current_phase: LearningPhaseSummary | null;
  started_at: string | null;
  completed_at: string | null;
  last_activity_at: string | null;
  total_time_spent_minutes: number;
}

interface ProjectSubmission {
  id: string;
  title: string;
  description: string;
  project_url: string;
  live_demo_url?: string;
  technologies: string[];
  skills_demonstrated: string[];
  status: string;
  overall_score: number | null;
  ai_review: Record<string, unknown> | string | null;
  created_at: string;
}

interface CertificateVerification {
  id: string;
  course_name: string;
  platform: string;
  certificate_url?: string;
  status: string;
  verification_method?: string | null;
  skills_covered: string[];
  confidence_score: number | null;
  created_at: string;
}

const formatDate = (value?: string | null) => {
  if (!value) return 'Not available';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';

  return date.toLocaleDateString();
};

const formatHours = (minutes?: number | null) => {
  if (!minutes || minutes <= 0) return '0h';
  const hours = minutes / 60;
  return `${hours % 1 === 0 ? hours.toFixed(0) : hours.toFixed(1)}h`;
};

const toList = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object') {
    const response = payload as { data?: unknown; results?: unknown };
    if (Array.isArray(response.data)) return response.data as T[];
    if (Array.isArray(response.results)) return response.results as T[];
  }
  return [];
};

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case 'completed':
    case 'verified':
      return 'default';
    case 'in_progress':
    case 'enrolled':
    case 'pending':
    case 'pending_review':
    case 'pending_verification':
      return 'secondary';
    case 'rejected':
    case 'failed':
      return 'destructive';
    default:
      return 'outline';
  }
};

const getStatusLabel = (status?: string | null) => {
  if (!status) return 'Not available';
  return status.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
};

const getProjectReviewText = (review: ProjectSubmission['ai_review']) => {
  if (!review) return null;

  if (typeof review === 'string') {
    const value = review.trim();
    return value || null;
  }

  if (typeof review === 'object') {
    const reviewData = review as Record<string, unknown>;
    const preferredTextKeys = ['detailed_feedback', 'feedback', 'summary', 'review'];

    for (const key of preferredTextKeys) {
      const value = reviewData[key];
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
    }

    const recommendations = reviewData.recommendations;
    if (Array.isArray(recommendations)) {
      const text = recommendations
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .join(' ')
        .trim();
      if (text) return text;
    }

    try {
      const serialized = JSON.stringify(reviewData);
      return serialized === '{}' ? null : serialized;
    } catch {
      return null;
    }
  }

  return null;
};

const CourseProgressPage = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [enrollments, setEnrollments] = useState<EnrollmentProgress[]>([]);
  const [projects, setProjects] = useState<ProjectSubmission[]>([]);
  const [certificates, setCertificates] = useState<CertificateVerification[]>([]);

  const fetchProgress = async () => {
    try {
      setIsLoading(true);

      const [enrollmentRes, projectRes, certificateRes] = await Promise.all([
        learningService.listEnrollments(),
        learningService.getUserProjects(),
        learningService.getUserCertificates(),
      ]);

      setEnrollments(toList<EnrollmentProgress>(enrollmentRes));
      setProjects(toList<ProjectSubmission>(projectRes));
      setCertificates(toList<CertificateVerification>(certificateRes));
    } catch (error) {
      toast({
        title: 'Could not load progress',
        description: learningService.handleApiError(error),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, []);

  const stats = useMemo(() => ({
    totalPaths: enrollments.length,
    completedPaths: enrollments.filter((item) => item.status === 'completed').length,
    activePaths: enrollments.filter((item) => ['enrolled', 'in_progress', 'paused'].includes(item.status)).length,
    submittedProjects: projects.length,
    reviewedProjects: projects.filter((item) => ['reviewed', 'approved', 'completed'].includes(item.status)).length,
    submittedCertificates: certificates.length,
    verifiedCertificates: certificates.filter((item) => item.status === 'verified').length,
  }), [certificates, enrollments, projects]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold">Progress</h1>
            <p className="text-muted-foreground">
              Track real learning path progress, submitted projects, and certificate verification status.
            </p>
          </div>
          <Button onClick={fetchProgress} variant="outline">
            Refresh progress
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <BookOpen className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.activePaths}</p>
                  <p className="text-xs text-muted-foreground">Active paths</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                  <CheckCircle2 className="h-5 w-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.completedPaths}</p>
                  <p className="text-xs text-muted-foreground">Completed paths</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                  <Code className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.submittedProjects}</p>
                  <p className="text-xs text-muted-foreground">Projects submitted</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-500/10">
                  <Award className="h-5 w-5 text-yellow-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.verifiedCertificates}</p>
                  <p className="text-xs text-muted-foreground">Verified certificates</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="paths" className="space-y-6">
          <TabsList>
            <TabsTrigger value="paths">
              <BookOpen className="mr-2 h-4 w-4" />
              Paths ({enrollments.length})
            </TabsTrigger>
            <TabsTrigger value="projects">
              <Code className="mr-2 h-4 w-4" />
              Projects ({projects.length})
            </TabsTrigger>
            <TabsTrigger value="certificates">
              <Award className="mr-2 h-4 w-4" />
              Certificates ({certificates.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="paths" className="space-y-4">
            {enrollments.length === 0 ? (
              <Card className="py-12 text-center">
                <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                <h3 className="mb-2 font-semibold">No learning paths yet</h3>
                <p className="mb-4 text-muted-foreground">Start a learning path to see real progress here.</p>
                <Button onClick={() => { window.location.href = '/learning'; }}>
                  Go to learning
                </Button>
              </Card>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {enrollments.map((enrollment, index) => {
                  const totalPhases = enrollment.learning_path?.phases?.length ?? 0;
                  const completedPhases = enrollment.completed_phases?.length ?? 0;

                  return (
                    <motion.div
                      key={enrollment.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card className="h-full">
                        <CardHeader className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <CardTitle className="text-lg">{enrollment.learning_path?.title || 'Learning Path'}</CardTitle>
                              <CardDescription>
                                {enrollment.career_goal || enrollment.learning_path?.category || 'Personalized learning path'}
                              </CardDescription>
                            </div>
                            <Badge variant={getStatusBadgeVariant(enrollment.status)}>
                              {getStatusLabel(enrollment.status)}
                            </Badge>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Overall progress</span>
                              <span className="font-medium">{enrollment.progress_percentage || 0}%</span>
                            </div>
                            <Progress value={enrollment.progress_percentage || 0} className="h-2" />
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="rounded-lg border p-3">
                              <div className="mb-1 flex items-center gap-2 text-muted-foreground">
                                <Target className="h-4 w-4" />
                                Phases
                              </div>
                              <p className="font-semibold">{completedPhases}/{totalPhases}</p>
                            </div>
                            <div className="rounded-lg border p-3">
                              <div className="mb-1 flex items-center gap-2 text-muted-foreground">
                                <Clock className="h-4 w-4" />
                                Time spent
                              </div>
                              <p className="font-semibold">{formatHours(enrollment.total_time_spent_minutes)}</p>
                            </div>
                          </div>

                          <div className="space-y-2 text-sm">
                            <div className="flex items-start gap-2 text-muted-foreground">
                              <TrendingUp className="mt-0.5 h-4 w-4" />
                              <div>
                                <p className="font-medium text-foreground">Current phase</p>
                                <p>{enrollment.current_phase?.title || 'No active phase selected yet'}</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-2 text-muted-foreground">
                              <Calendar className="mt-0.5 h-4 w-4" />
                              <div>
                                <p className="font-medium text-foreground">Last activity</p>
                                <p>{formatDate(enrollment.last_activity_at || enrollment.started_at)}</p>
                              </div>
                            </div>
                          </div>

                          {!!enrollment.learning_path?.phases?.length && (
                            <div className="space-y-2">
                              <p className="text-sm font-medium">Phase breakdown</p>
                              <div className="space-y-2">
                                {enrollment.learning_path.phases.map((phase) => {
                                  const isCompleted = enrollment.completed_phases?.includes(phase.id);
                                  const isCurrent = enrollment.current_phase?.id === phase.id;

                                  return (
                                    <div key={phase.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                                      <div>
                                        <p className="font-medium">{phase.order}. {phase.title}</p>
                                        <p className="text-muted-foreground">{phase.estimated_hours}h · {phase.resources_count} resources</p>
                                      </div>
                                      <Badge variant={isCompleted ? 'default' : isCurrent ? 'secondary' : 'outline'}>
                                        {isCompleted ? 'Completed' : isCurrent ? 'Current' : 'Pending'}
                                      </Badge>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="projects" className="space-y-4">
            {projects.length === 0 ? (
              <Card className="py-12 text-center">
                <Code className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                <h3 className="mb-2 font-semibold">No project submissions yet</h3>
                <p className="mb-4 text-muted-foreground">Submitted learning projects will appear here after you send them for review.</p>
                <Button onClick={() => { window.location.href = '/learning'; }}>
                  Go to learning
                </Button>
              </Card>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {projects.map((project, index) => {
                  const aiReviewText = getProjectReviewText(project.ai_review);

                  return (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card className="h-full">
                      <CardHeader className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <CardTitle className="text-lg">{project.title}</CardTitle>
                            <CardDescription>{project.description}</CardDescription>
                          </div>
                          <Badge variant={getStatusBadgeVariant(project.status)}>
                            {getStatusLabel(project.status)}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="rounded-lg border p-3">
                            <p className="text-muted-foreground">Submitted</p>
                            <p className="font-semibold">{formatDate(project.created_at)}</p>
                          </div>
                          <div className="rounded-lg border p-3">
                            <p className="text-muted-foreground">Review score</p>
                            <p className="font-semibold">{project.overall_score ?? 'Pending'}</p>
                          </div>
                        </div>

                        {!!project.technologies?.length && (
                          <div>
                            <p className="mb-2 text-sm font-medium">Technologies</p>
                            <div className="flex flex-wrap gap-2">
                              {project.technologies.map((tech) => (
                                <Badge key={tech} variant="outline">{tech}</Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {!!project.skills_demonstrated?.length && (
                          <div>
                            <p className="mb-2 text-sm font-medium">Skills demonstrated</p>
                            <div className="flex flex-wrap gap-2">
                              {project.skills_demonstrated.map((skill) => (
                                <Badge key={skill} variant="secondary">{skill}</Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {aiReviewText && (
                          <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                            <p className="mb-1 font-medium">AI review</p>
                            <p className="text-muted-foreground">{aiReviewText}</p>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                          <Button asChild size="sm" variant="outline">
                            <a href={project.project_url} target="_blank" rel="noreferrer">
                              <ExternalLink className="mr-2 h-4 w-4" />
                              Project link
                            </a>
                          </Button>
                          {project.live_demo_url && (
                            <Button asChild size="sm" variant="outline">
                              <a href={project.live_demo_url} target="_blank" rel="noreferrer">
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Live demo
                              </a>
                            </Button>
                          )}
                        </div>
                      </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="certificates" className="space-y-4">
            {certificates.length === 0 ? (
              <Card className="py-12 text-center">
                <Award className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                <h3 className="mb-2 font-semibold">No certificate submissions yet</h3>
                <p className="mb-4 text-muted-foreground">Submitted certificates will appear here with their verification status.</p>
                <Button onClick={() => { window.location.href = '/learning'; }}>
                  Go to learning
                </Button>
              </Card>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {certificates.map((certificate, index) => (
                  <motion.div
                    key={certificate.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className="h-full">
                      <CardHeader className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <CardTitle className="text-lg">{certificate.course_name}</CardTitle>
                            <CardDescription>{certificate.platform}</CardDescription>
                          </div>
                          <Badge variant={getStatusBadgeVariant(certificate.status)}>
                            {getStatusLabel(certificate.status)}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="rounded-lg border p-3">
                            <p className="text-muted-foreground">Submitted</p>
                            <p className="font-semibold">{formatDate(certificate.created_at)}</p>
                          </div>
                          <div className="rounded-lg border p-3">
                            <p className="text-muted-foreground">Confidence</p>
                            <p className="font-semibold">
                              {typeof certificate.confidence_score === 'number'
                                ? `${Math.round(certificate.confidence_score <= 1 ? certificate.confidence_score * 100 : certificate.confidence_score)}%`
                                : 'Pending'}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                          <p className="mb-1 font-medium">Verification method</p>
                          <p className="text-muted-foreground">{getStatusLabel(certificate.verification_method)}</p>
                        </div>

                        {!!certificate.skills_covered?.length && (
                          <div>
                            <p className="mb-2 text-sm font-medium">Skills covered</p>
                            <div className="flex flex-wrap gap-2">
                              {certificate.skills_covered.map((skill) => (
                                <Badge key={skill} variant="secondary">{skill}</Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {certificate.certificate_url && (
                          <Button asChild size="sm" variant="outline">
                            <a href={certificate.certificate_url} target="_blank" rel="noreferrer">
                              <ExternalLink className="mr-2 h-4 w-4" />
                              View certificate
                            </a>
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default CourseProgressPage;
