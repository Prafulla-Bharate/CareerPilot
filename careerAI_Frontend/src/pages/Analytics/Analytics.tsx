import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { analyticsService } from '@/services/analytics.service';
import type {
  DashboardAnalytics,
  MetricsSummary,
} from '@/services/analytics.service';
import type {
  CareerAnalytics,
  LearningAnalytics,
  JobSearchAnalytics,
  InterviewAnalyticsFull,
  AnalyticsActivity,
} from '@/types/api.types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pct(value: number | string | null | undefined): string {
  const n = parseFloat(String(value ?? 0));
  return isNaN(n) ? '0%' : `${Math.round(n)}%`;
}

function hrs(minutes: number | string | null | undefined): string {
  const m = parseFloat(String(minutes ?? 0));
  if (isNaN(m)) return '0h';
  const h = Math.floor(m / 60);
  const rem = Math.round(m % 60);
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

function score(value: number | string | null | undefined): string {
  const n = parseFloat(String(value ?? 0));
  return isNaN(n) ? '—' : `${Math.round(n * 10) / 10}`;
}

/** Build heatmap from recent activities */
function buildHeatmap(activities: AnalyticsActivity[]): { date: string; count: number }[] {
  const map: Record<string, number> = {};
  const today = new Date();
  // initialise last 84 days (12 weeks)
  for (let i = 83; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    map[key] = 0;
  }
  activities.forEach((a) => {
    const key = (a.created_at ?? '').slice(0, 10);
    if (key && key in map) map[key] = (map[key] ?? 0) + 1;
  });
  return Object.entries(map).map(([date, count]) => ({ date, count }));
}

/** Group heatmap cells by week */
function toWeeks(cells: { date: string; count: number }[]): { date: string; count: number }[][] {
  const weeks: { date: string; count: number }[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

function heatColor(count: number): string {
  if (count === 0) return 'bg-muted';
  if (count < 3) return 'bg-emerald-900';
  if (count < 6) return 'bg-emerald-700';
  if (count < 10) return 'bg-emerald-500';
  return 'bg-emerald-400';
}

// ─── Sub-components ──────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}
const StatCard: React.FC<StatCardProps> = ({ label, value, sub, color = 'text-foreground' }) => (
  <div className="bg-card border border-border rounded-xl p-4 flex flex-col gap-1">
    <span className="text-muted-foreground text-sm">{label}</span>
    <span className={`text-2xl font-bold ${color}`}>{value}</span>
    {sub && <span className="text-muted-foreground text-xs">{sub}</span>}
  </div>
);

interface ProgressBarProps {
  label: string;
  value: number;
  color?: string;
}
const ProgressBar: React.FC<ProgressBarProps> = ({ label, value, color = 'bg-emerald-500' }) => (
  <div className="flex flex-col gap-1">
    <div className="flex justify-between text-sm">
      <span className="text-foreground">{label}</span>
      <span className="text-muted-foreground">{Math.round(value)}%</span>
    </div>
    <div className="h-2 bg-muted rounded-full overflow-hidden">
      <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  </div>
);

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ─── Main Component ──────────────────────────────────────────────────────────

const Analytics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardAnalytics | null>(null);
  const [careerData, setCareerData] = useState<CareerAnalytics | null>(null);
  const [learningData, setLearningData] = useState<LearningAnalytics | null>(null);
  const [jobData, setJobData] = useState<JobSearchAnalytics | null>(null);
  const [interviewData, setInterviewData] = useState<InterviewAnalyticsFull | null>(null);
  const [heatmapCells, setHeatmapCells] = useState<{ date: string; count: number }[]>([]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Main dashboard is required; all others are best-effort
      const dashRes = await analyticsService.getDashboard();
      const dash: DashboardAnalytics = (dashRes as unknown as { data?: DashboardAnalytics }).data ?? (dashRes as unknown as DashboardAnalytics);
      setDashboard(dash);

      // Build heatmap from recent activities
      const activities = dash.recent_activities ?? [];
      setHeatmapCells(buildHeatmap(activities));

      // Pre-populate from dashboard if available
      if (dash.career_analytics) setCareerData(dash.career_analytics);
      if (dash.learning_analytics) setLearningData(dash.learning_analytics);
      if (dash.job_search_analytics) setJobData(dash.job_search_analytics);
      if (dash.interview_analytics) setInterviewData(dash.interview_analytics);

      // Fetch detailed analytics in parallel (gracefully ignore 4xx)
      const [careerRes, learnRes, jobRes, intRes] = await Promise.allSettled([
        analyticsService.getCareerAnalytics(),
        analyticsService.getLearningAnalytics(),
        analyticsService.getJobSearchAnalytics(),
        analyticsService.getInterviewAnalytics(),
      ]);

      if (careerRes.status === 'fulfilled') {
        const v = (careerRes.value as { data?: CareerAnalytics } & CareerAnalytics).data ?? careerRes.value as unknown as CareerAnalytics;
        if (v) setCareerData(v);
      }
      if (learnRes.status === 'fulfilled') {
        const v = (learnRes.value as { data?: LearningAnalytics } & LearningAnalytics).data ?? learnRes.value as unknown as LearningAnalytics;
        if (v) setLearningData(v);
      }
      if (jobRes.status === 'fulfilled') {
        const v = (jobRes.value as { data?: JobSearchAnalytics } & JobSearchAnalytics).data ?? jobRes.value as unknown as JobSearchAnalytics;
        if (v) setJobData(v);
      }
      if (intRes.status === 'fulfilled') {
        const v = (intRes.value as { data?: InterviewAnalyticsFull } & InterviewAnalyticsFull).data ?? intRes.value as unknown as InterviewAnalyticsFull;
        if (v) setInterviewData(v);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const handleFocus = () => { fetchAll(); };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchAll();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchAll]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-muted-foreground">Loading your analytics…</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-6 max-w-md text-center space-y-4">
            <p className="text-red-400 text-lg font-medium">Could not load analytics</p>
            <p className="text-muted-foreground text-sm">{error}</p>
            <button
              onClick={fetchAll}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-lg text-sm font-medium transition"
            >
              Retry
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const metrics: MetricsSummary | undefined = dashboard?.metrics_summary;
  const streak = learningData?.current_streak_days ?? metrics?.current_streak ?? 0;
  const longestStreak = learningData?.longest_streak_days ?? 0;
  const profileCompletion = metrics?.profile_completeness ?? 0;
  const dashboardLearningHours = parseFloat(String(metrics?.total_learning_hours ?? 0)) || 0;
  const learningAnalyticsHours = parseFloat(String(learningData?.total_learning_time_hours ?? 0)) || 0;
  const effectiveLearningHours = Math.max(learningAnalyticsHours, dashboardLearningHours);

  // ── Job funnel chart data ─────────────────────────────────────────────────
  const jobFunnel = jobData ? [
    { name: 'Applied', value: jobData.total_applications ?? 0 },
    { name: 'Reviewed', value: jobData.reviewed_applications ?? 0 },
    { name: 'Interviews', value: jobData.interviews_scheduled ?? 0 },
    { name: 'Offers', value: jobData.offers_received ?? 0 },
  ] : [];

  // ── Skills by type bar chart ───────────────────────────────────────────────
  const scoresByType = interviewData?.scores_by_type
    ? Object.entries(interviewData.scores_by_type).map(([type, avg]) => ({
        type: type.replace(/_/g, ' '),
        score: Math.round(parseFloat(String(avg)) * 10) / 10,
      }))
    : [];

  // ── Category progress (learning) ──────────────────────────────────────────
  const categoryProgress = learningData?.category_progress
    ? Object.entries(learningData.category_progress).map(([cat, pct]) => ({
        name: cat.replace(/_/g, ' '),
        pct: typeof pct === 'number' ? pct : parseFloat(String(pct)),
      }))
    : [];

  // ── Time distribution pie ─────────────────────────────────────────────────
  const totalLearnTime = effectiveLearningHours * 60;
  const timePie: { name: string; value: number }[] = [];
  if (totalLearnTime > 0) timePie.push({ name: 'Learning', value: Math.round(totalLearnTime) });
  const interviewTime = parseFloat(String(interviewData?.total_practice_time_hours ?? 0)) * 60;
  if (interviewTime > 0) timePie.push({ name: 'Interview Prep', value: Math.round(interviewTime) });
  const pieData = timePie;

  // ── Heatmap weeks ─────────────────────────────────────────────────────────
  const heatmapWeeks = toWeeks(heatmapCells);

  return (
    <DashboardLayout>
    <div className="min-h-screen bg-background text-foreground">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-primary/10 to-background border-b border-border px-6 py-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-foreground mb-1">Career Analytics</h1>
          <p className="text-muted-foreground text-sm">Your preparation progress at a glance</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">

        {/* ── Quick Stats ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Current Streak"
            value={`${streak}d`}
            sub={`Best: ${longestStreak}d`}
            color="text-emerald-400"
          />
          <StatCard
            label="Learning Time"
            value={hrs(effectiveLearningHours * 60)}
            sub={`${learningData?.total_resources_completed ?? 0} resources done`}
          />
          <StatCard
            label="Applications"
            value={jobData?.total_applications ?? 0}
            sub={`${jobData?.offers_received ?? 0} offers`}
            color="text-blue-400"
          />
          <StatCard
            label="Interview Prep"
            value={`${score(interviewData?.average_score)}`}
            sub={`${interviewData?.total_practice_sessions ?? 0} sessions avg score`}
            color="text-purple-400"
          />
        </div>

        {/* ── Activity Heatmap ─────────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-foreground">Activity Heatmap (12 weeks)</h2>
          <div className="overflow-x-auto">
            <div className="flex gap-1 min-w-max">
              {heatmapWeeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-1">
                  {week.map((cell) => (
                    <div
                      key={cell.date}
                      title={`${cell.date}: ${cell.count} activities`}
                      className={`w-3 h-3 rounded-sm ${heatColor(cell.count)}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Less</span>
            {['bg-muted','bg-emerald-900','bg-emerald-700','bg-emerald-500','bg-emerald-400'].map((c) => (
              <span key={c} className={`w-3 h-3 rounded-sm ${c}`} />
            ))}
            <span>More</span>
          </div>
        </div>

        {/* ── Two-column: Learning + Job Search ────────────────────────────── */}
        <div className="grid md:grid-cols-2 gap-6">

          {/* Learning Analytics */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Learning Progress</h2>
              <span className="text-xs text-muted-foreground">
                {pct(learningData?.completion_rate)} done
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/60 rounded-lg p-3 text-center">
                <div className="text-xl font-bold text-emerald-400">
                  {learningData?.total_resources_completed ?? 0}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Resources Completed</div>
              </div>
              <div className="bg-muted/60 rounded-lg p-3 text-center">
                <div className="text-xl font-bold text-blue-400">
                  {hrs(effectiveLearningHours * 60)}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Total Learning Time</div>
              </div>
            </div>
            {categoryProgress.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">By Category</p>
                {categoryProgress.slice(0, 5).map((c) => (
                  <ProgressBar key={c.name} label={c.name} value={c.pct} color="bg-blue-500" />
                ))}
              </div>
            )}
          </div>

          {/* Job Search Analytics */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Job Search Funnel</h2>
              <span className="text-xs text-muted-foreground">
                {pct(jobData?.offer_rate)} offer rate
              </span>
            </div>
            {jobFunnel.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={jobFunnel} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                  <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-8">
                No job applications tracked yet. Start applying to see your funnel!
              </p>
            )}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-muted/50 rounded-lg py-2">
                <div className="font-bold text-foreground">{pct(jobData?.response_rate)}</div>
                <div className="text-muted-foreground">Response Rate</div>
              </div>
              <div className="bg-muted/50 rounded-lg py-2">
                <div className="font-bold text-foreground">{pct(jobData?.interview_rate)}</div>
                <div className="text-muted-foreground">Interview Rate</div>
              </div>
              <div className="bg-muted/50 rounded-lg py-2">
                <div className="font-bold text-foreground">{pct(jobData?.offer_rate)}</div>
                <div className="text-muted-foreground">Offer Rate</div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Interview Analytics ──────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Interview Performance</h2>
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span>{interviewData?.total_practice_sessions ?? 0} practice sessions</span>
              <span>{interviewData?.total_questions_answered ?? 0} questions</span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-muted/60 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-purple-400">{score(interviewData?.average_score)}</div>
              <div className="text-xs text-muted-foreground mt-0.5">Avg Score</div>
            </div>
            <div className="bg-muted/60 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-emerald-400">{score(interviewData?.best_score)}</div>
              <div className="text-xs text-muted-foreground mt-0.5">Best Score</div>
            </div>
            <div className="bg-muted/60 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-blue-400">
                {hrs((parseFloat(String(interviewData?.total_practice_time_hours ?? 0)) * 60))}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Practice Time</div>
            </div>
            <div className="bg-muted/60 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-yellow-400">
                {interviewData?.total_real_interviews ?? 0}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Real Interviews</div>
            </div>
          </div>

          {/* Scores by question type */}
          {scoresByType.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Performance by Type</p>
              {scoresByType.map((s) => (
                <ProgressBar key={s.type} label={s.type} value={s.score} color="bg-purple-500" />
              ))}
            </div>
          )}

          {/* Strengths & Weaknesses */}
          {((interviewData?.strongest_areas?.length ?? 0) > 0 ||
            (interviewData?.weakest_areas?.length ?? 0) > 0) && (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-emerald-400 font-medium">Strongest Areas</p>
                {(interviewData?.strongest_areas ?? []).map((a) => (
                  <span key={a} className="inline-block bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-xs px-2 py-0.5 rounded-full mr-1 mb-1">
                    {a.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
              <div className="space-y-1">
                <p className="text-xs text-red-400 font-medium">Areas to Improve</p>
                {(interviewData?.weakest_areas ?? []).map((a) => (
                  <span key={a} className="inline-block bg-red-500/10 text-red-600 dark:text-red-300 text-xs px-2 py-0.5 rounded-full mr-1 mb-1">
                    {a.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Career Analytics ───────────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Career Readiness</h2>
            <span className="text-emerald-400 font-bold text-lg">{pct(careerData?.overall_progress)}</span>
          </div>
          <ProgressBar label="Overall Progress" value={parseFloat(String(careerData?.overall_progress ?? 0))} color="bg-emerald-500" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center text-xs">
            <div className="bg-muted/50 rounded-lg py-2">
              <div className="font-bold text-foreground text-lg">{careerData?.total_skills ?? 0}</div>
              <div className="text-muted-foreground">Total Skills</div>
            </div>
            <div className="bg-muted/50 rounded-lg py-2">
              <div className="font-bold text-emerald-400 text-lg">{careerData?.acquired_skills ?? 0}</div>
              <div className="text-muted-foreground">Acquired</div>
            </div>
            <div className="bg-muted/50 rounded-lg py-2">
              <div className="font-bold text-yellow-400 text-lg">{careerData?.in_progress_skills ?? 0}</div>
              <div className="text-muted-foreground">In Progress</div>
            </div>
            <div className="bg-muted/50 rounded-lg py-2">
              <div className="font-bold text-blue-400 text-lg">{pct(careerData?.skills_progress)}</div>
              <div className="text-muted-foreground">Skills Progress</div>
            </div>
          </div>
          {(careerData?.strong_skills?.length ?? 0) > 0 && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Strong Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {(careerData?.strong_skills ?? []).map((s: string) => (
                  <span key={s} className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-xs px-2 py-0.5 rounded-full">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
          {(careerData?.next_steps?.length ?? 0) > 0 && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Recommended Next Steps</p>
              <div className="space-y-2">
                {(careerData?.next_steps ?? []).map((step: { title: string; description: string; priority: string }, i: number) => (
                  <div key={i} className="flex items-start gap-2 bg-muted/40 rounded-lg p-3">
                    <span className={`text-xs font-bold mt-0.5 px-1.5 py-0.5 rounded ${
                      step.priority === 'high'
                        ? 'bg-red-900/60 text-red-300'
                        : 'bg-yellow-900/60 text-yellow-300'
                    }`}>
                      {step.priority}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{step.title}</p>
                      <p className="text-xs text-muted-foreground">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Time Distribution + Profile Completion ─────────────────────── */}
        <div className="grid md:grid-cols-2 gap-6">

          {/* Time distribution pie */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-foreground">⏱ Time Distribution</h2>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    outerRadius={75}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${Math.round(percent * 100)}%`}
                    labelLine={false}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground text-center">
                No tracked time yet. Complete learning resources or interview sessions to see real time distribution.
              </div>
            )}
          </div>

          {/* Profile + streak summary */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-foreground">👤 Profile & Streaks</h2>
            <ProgressBar label="Profile Completion" value={parseFloat(String(profileCompletion))} color="bg-blue-500" />
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border border-emerald-500/15 rounded-xl p-4 text-center">
                <div className="text-4xl font-extrabold text-emerald-400">{streak}</div>
                <div className="text-xs text-muted-foreground mt-1">Current Streak</div>
                <div className="text-muted-foreground text-xs">days in a row</div>
              </div>
              <div className="bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 border border-yellow-500/15 rounded-xl p-4 text-center">
                <div className="text-4xl font-extrabold text-yellow-400">{longestStreak}</div>
                <div className="text-xs text-muted-foreground mt-1">Longest Streak</div>
                <div className="text-muted-foreground text-xs">personal best</div>
              </div>
            </div>
            <div className="text-xs text-muted-foreground border-t border-border pt-3">
              Total sessions: <span className="text-foreground font-medium">{metrics?.total_sessions ?? 0}</span>
              {' · '}
              Practice sessions: <span className="text-foreground font-medium">{metrics?.total_practice_sessions ?? 0}</span>
            </div>
          </div>
        </div>

        {/* ── Interview Scores Bar Chart ────────────────────────────────────── */}
        {scoresByType.length > 0 && (
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-foreground">📊 Scores by Question Type</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={scoresByType} margin={{ top: 5, right: 10, left: -20, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="type" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-20} textAnchor="end" />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Bar dataKey="score" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* ── Refresh Button ────────────────────────────────────────────────── */}
        <div className="flex justify-center pb-4">
          <button
            onClick={fetchAll}
            className="bg-muted hover:bg-muted/80 text-foreground text-sm px-6 py-2 rounded-lg transition border border-border"
          >
            Refresh Analytics
          </button>
        </div>

      </div>
    </div>
    </DashboardLayout>
  );
};

export default Analytics;
