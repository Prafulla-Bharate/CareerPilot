import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { analyticsService } from '@/services/analytics.service';
import type { DashboardAnalytics } from '@/services/analytics.service';
import {
  TrendingUp,
  BookOpen,
  Mic,
  Briefcase,
  BarChart3,
  User,
  ArrowRight,
  Clock,
  CheckCircle,
  Zap,
  ChevronRight,
  Loader2,
} from 'lucide-react';

// ─── Section Cards ─────────────────────────────────────────────────────────

interface SectionCard {
  title: string;
  description: string;
  href: string;
  icon: React.ElementType;
  gradient: string;
  badge?: string;
  badgeColor?: string;
}

const SECTIONS: SectionCard[] = [
  {
    title: 'Career Prediction',
    description: 'Discover your ideal career path. Get skill gap analysis and market trend insights.',
    href: '/predictions',
    icon: TrendingUp,
    gradient: 'from-pink-500 via-rose-500 to-pink-600',
    badge: 'Trending',
    badgeColor: 'bg-pink-500/20 text-pink-300',
  },
  {
    title: 'Learning Path',
    description: 'Follow your personalized learning roadmap. Curated courses to close skill gaps.',
    href: '/learning',
    icon: BookOpen,
    gradient: 'from-emerald-500 via-teal-500 to-emerald-600',
    badge: 'Continue',
    badgeColor: 'bg-emerald-500/20 text-emerald-300',
  },
  {
    title: 'Interview Prep',
    description: 'Realistic mock interviews with instant feedback. Practice until you ace it.',
    href: '/interview',
    icon: Mic,
    gradient: 'from-orange-500 via-amber-500 to-orange-600',
    badge: 'Practice',
    badgeColor: 'bg-orange-500/20 text-orange-300',
  },
  {
    title: 'Job Search',
    description: 'Find perfectly matched jobs. Apply with confidence using readiness scores.',
    href: '/jobs',
    icon: Briefcase,
    gradient: 'from-cyan-500 via-blue-500 to-cyan-600',
  },
  {
    title: 'Analytics',
    description: 'Track your progress. Streaks, badges, heatmaps and career readiness scores.',
    href: '/analytics',
    icon: BarChart3,
    gradient: 'from-indigo-500 via-purple-500 to-indigo-600',
  },
  {
    title: 'My Profile',
    description: 'Keep your profile sharp. A complete profile gets 3x more job matches.',
    href: '/profile',
    icon: User,
    gradient: 'from-blue-500 via-blue-600 to-indigo-600',
  },
];

// ─── Step guide ────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, title: 'Complete Profile', href: '/profile', icon: User, description: 'Add your skills, experience & education' },
  { id: 2, title: 'Get Career Prediction', href: '/predictions', icon: TrendingUp, description: 'Discover your best-fit career path' },
  { id: 3, title: 'Start Learning', href: '/learning', icon: BookOpen, description: 'Follow your custom learning roadmap' },
  { id: 4, title: 'Practice Interviews', href: '/interview', icon: Mic, description: 'Build confidence with mock interviews' },
  { id: 5, title: 'Apply for Jobs', href: '/jobs', icon: Briefcase, description: 'Apply when you feel ready' },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

function greeting(name: string): string {
  const h = new Date().getHours();
  const time = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return `${time}, ${name}!`;
}

function hrs(minutes: number): string {
  if (!minutes) return '0h';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}

// ─── Component ──────────────────────────────────────────────────────────────

const Home: React.FC = () => {
  const { user } = useAuth();

  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const firstName = user?.first_name || user?.name?.split(' ')[0] || 'there';

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await analyticsService.getDashboard();
      const data: DashboardAnalytics = (res as unknown as { data?: DashboardAnalytics }).data ?? (res as unknown as DashboardAnalytics);
      setAnalytics(data);
    } catch {
      // non-critical — home still works without analytics
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

    useEffect(() => {
      const today = new Date().toISOString().slice(0, 10);
      const lastLogged = localStorage.getItem('_last_activity_day');

      if (lastLogged !== today) {
        analyticsService.logActivity({
          activity_type: 'page_view',
          description: 'Daily app visit',
        }).then(() => {
          localStorage.setItem('_last_activity_day', today);
        }).catch(() => {});
      }
    }, []);

  useEffect(() => {
    const handleFocus = () => { fetchAnalytics(); };
    // no-op moved below
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchAnalytics();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchAnalytics]);

  const streak = analytics?.learning_analytics?.current_streak_days ?? analytics?.metrics_summary?.current_streak ?? 0;
  const dashboardLearningHours = parseFloat(String(analytics?.metrics_summary?.total_learning_hours ?? 0)) || 0;
  const learningAnalyticsHours = parseFloat(String(analytics?.learning_analytics?.total_learning_time_hours ?? 0)) || 0;
  const learningTimeMin = Math.round(Math.max(learningAnalyticsHours, dashboardLearningHours) * 60);
  const applications = analytics?.job_search_analytics?.total_applications ?? 0;
  const sessions = analytics?.interview_analytics?.total_practice_sessions ?? 0;
  const profilePct = analytics?.metrics_summary?.profile_completeness ?? 0;

  // Determine user's current step for the progress guide
  const currentStep = (() => {
    if (!analytics && !loading) return 1;
    if (profilePct < 60) return 1;
    if (!analytics?.career_analytics || parseFloat(String(analytics.career_analytics.overall_progress ?? 0)) < 5) return 2;
    if ((analytics?.learning_analytics?.total_resources_completed ?? 0) < 3) return 3;
    if (sessions < 3) return 4;
    return 5;
  })();

  const statsItems = [
    { label: 'Day Streak', value: streak > 0 ? `${streak}d` : '—', sub: 'Keep going!', color: 'text-orange-400' },
    { label: 'Learning Time', value: hrs(learningTimeMin), sub: 'Total time studied', color: 'text-emerald-400' },
    { label: 'Applications', value: String(applications), sub: 'Jobs applied to', color: 'text-cyan-400' },
    { label: 'Mock Sessions', value: String(sessions), sub: 'Interviews practiced', color: 'text-purple-400' },
  ];

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
  const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-10 pb-12">

        {/* ── Hero Welcome ─────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-card via-card to-primary/10 border border-border p-8"
        >
          {/* Background blur orbs */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-accent/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
                {greeting(firstName)} 👋
              </h1>
              <p className="text-muted-foreground text-base max-w-xl">
                Your personalized career preparation hub. Pick a section below and keep moving forward.
              </p>

              {/* Mini CTA based on step */}
              {!loading && (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    to={STEPS[currentStep - 1]?.href ?? '/learning'}
                    className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white text-sm font-medium px-4 py-2 rounded-xl transition-all shadow-lg shadow-primary/25"
                  >
                    <Zap className="w-4 h-4" />
                    {currentStep === 1 && 'Complete your profile'}
                    {currentStep === 2 && 'Get career prediction'}
                    {currentStep === 3 && 'Continue learning'}
                    {currentStep === 4 && 'Practice interview'}
                    {currentStep === 5 && 'Find jobs now'}
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/analytics"
                    className="inline-flex items-center gap-2 bg-muted hover:bg-muted/80 text-foreground text-sm font-medium px-4 py-2 rounded-xl transition-all border border-border"
                  >
                    <BarChart3 className="w-4 h-4" />
                    View progress
                  </Link>
                </div>
              )}
            </div>

            {/* Quick stats */}
            {loading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Loading stats…</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 min-w-max">
                {statsItems.map((s) => (
                  <div key={s.label} className="bg-muted/40 rounded-xl p-3 text-center min-w-[90px] border border-border">
                    <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* ── Main Section Cards ────────────────────────────────────────── */}
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-4">
            Jump to a Section
          </h2>
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {SECTIONS.map((sec) => (
              <motion.div key={sec.href} variants={item}>
                <Link
                  to={sec.href}
                  className="group relative overflow-hidden rounded-2xl bg-card border border-border p-6 flex flex-col gap-4 hover:border-primary/30 hover:-translate-y-1 transition-all duration-300 shadow-lg hover:shadow-xl"
                >
                  {/* Gradient glow on hover */}
                  <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 bg-gradient-to-br ${sec.gradient} transition-opacity duration-300 rounded-2xl pointer-events-none`} />

                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${sec.gradient} flex items-center justify-center shadow-lg flex-shrink-0`}>
                      <sec.icon className="w-6 h-6 text-white" />
                    </div>
                    {sec.badge && (
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${sec.badgeColor}`}>
                        {sec.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground text-base mb-1.5">{sec.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{sec.description}</p>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-foreground transition-colors">
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* ── Progress Guide ────────────────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
              Your Journey
            </h2>
            <span className="text-xs text-muted-foreground">Step {currentStep} of {STEPS.length}</span>
          </div>

          <div className="bg-card rounded-2xl border border-border divide-y divide-border overflow-hidden">
            {STEPS.map((step, idx) => {
              const isDone = idx + 1 < currentStep;
              const isCurrent = idx + 1 === currentStep;
              return (
                <Link
                  key={step.id}
                  to={step.href}
                  className={`flex items-center gap-4 px-5 py-4 transition-colors ${
                    isCurrent ? 'bg-primary/10 hover:bg-primary/15' : 'hover:bg-white/3'
                  }`}
                >
                  {/* Step indicator */}
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                    isDone
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : isCurrent
                      ? 'bg-primary text-white shadow-lg shadow-primary/30'
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {isDone ? <CheckCircle className="w-4 h-4" /> : step.id}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-medium ${isDone ? 'text-muted-foreground line-through' : isCurrent ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {step.title}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] bg-primary/20 text-primary font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide">
                          Current
                        </span>
                      )}
                    </div>
                    <p className={`text-xs mt-0.5 ${isDone ? 'text-muted-foreground/70' : 'text-muted-foreground'}`}>
                      {step.description}
                    </p>
                  </div>

                  {/* Arrow */}
                  {!isDone && (
                    <ChevronRight className={`w-4 h-4 flex-shrink-0 ${isCurrent ? 'text-primary' : 'text-muted-foreground'}`} />
                  )}
                </Link>
              );
            })}
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default Home;
