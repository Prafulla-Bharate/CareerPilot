import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { careerService } from '@/services/career.service';
import { learningService } from '@/services/learning.service';
import {
  TrendingUp,
  Target,
  Briefcase,
  DollarSign,
  BarChart3,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Zap,
  Building2,
  MapPin,
  Users,
  GraduationCap,
  Rocket,
  Award,
  Clock,
  TrendingDown,
  Star,
  BookOpen,
  Sparkles,
  Activity,
  LineChart,
} from 'lucide-react';

interface CareerPrediction {
  id: string;           // synthetic: 'primary' | 'alt-0' etc — for local keying only
  predicted_career: string;
  match_score: number;  // 0-100
  reasoning: string;
  why_this_career?: string[];
  skills_matched: string[];
  skills_to_develop: string[];
  experience_matched?: string[];
  education_matched?: string[];
  market_demand: string;
  salary_range: string;
  growth_potential: string;
  job_openings?: number;
  avg_salary?: number;
  trends: {
    current: string;
    future: string;
    technologies: string[];
  } | null;
  is_accepted: boolean | null;
  feedback?: string | null;
  source?: string;
}

interface CareerInsights {
  profile_match: {
    matching_skills: string[];
    matching_experience: string[];
    matching_education: string[];
    match_percentage: number;
  };
  market_data: {
    job_openings: number;
    avg_salary: number;
    salary_range: { min: number; max: number };
    top_companies: string[];
    top_locations: string[];
    demand_trend: 'rising' | 'stable' | 'declining';
  };
  trends: {
    current_trend: string;
    future_outlook: string;
    emerging_technologies: string[];
    industry_growth: number;
  };
  career_path: {
    entry_roles: string[];
    mid_roles: string[];
    senior_roles: string[];
    time_to_senior: string;
  };
  salary_progression: {
    entry: number;
    mid: number;
    senior: number;
    growth_percentage: number;
  };
  success_factors: string[];
  challenges: string[];
  day_in_life: string;
}

const CareerPredictions = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [predictions, setPredictions] = useState<CareerPrediction[]>([]);
  const [predictionSource, setPredictionSource] = useState<string>('');
  const [predictionTimestamp, setPredictionTimestamp] = useState<string>('');
  // Real backend UUID for accept/reject/insights calls
  const [predictionId, setPredictionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ [key: string]: string }>({});
  const [selectedPrediction, setSelectedPrediction] = useState<CareerPrediction | null>(null);
  const [careerInsights, setCareerInsights] = useState<CareerInsights | null>(null);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);
  const [showInsightsModal, setShowInsightsModal] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);

  // ── Helper: map backend response → local CareerPrediction[] ──────────────
  const mapPredictionResponse = useCallback((response: any): CareerPrediction[] => {
    if (!response?.primary_career) return [];
    return [
      {
        id: 'primary',
        predicted_career: response.primary_career.title,
        match_score: Math.round((response.primary_career.confidence || 0) * 100),
        reasoning: response.primary_career.description || '',
        skills_matched: response.primary_career.skills_matched || [],
        skills_to_develop: response.primary_career.skills_to_develop || [],
        market_demand: response.primary_career.demand_level || 'High',
        salary_range: response.primary_career.salary_range_str
          || (response.primary_career.salary_range
            ? `₹${(response.primary_career.salary_range.min || 0).toLocaleString('en-IN')} - ₹${(response.primary_career.salary_range.max || 0).toLocaleString('en-IN')}`
            : ''),
        growth_potential: response.primary_career.growth_rate || '',
        trends: response.primary_career.trends || null,
        is_accepted: response.is_accepted === true
          ? (response.accepted_career_title === response.primary_career.title ? true : null)
          : response.is_accepted === false ? false : null,
        job_openings: response.primary_career.job_openings || 0,
        avg_salary: response.primary_career.avg_salary || 0,
        source: response.source || '',
      },
      ...(response.alternative_careers || []).map((alt: any, index: number) => ({
        id: `alt-${index}`,
        predicted_career: alt.title,
        match_score: Math.round((alt.confidence || 0) * 100),
        reasoning: alt.description || '',
        skills_matched: alt.skills_matched || [],
        skills_to_develop: alt.skills_to_develop || [],
        market_demand: alt.demand_level || 'Medium',
        salary_range: alt.salary_range_str
          || (alt.salary_range
            ? `₹${(alt.salary_range.min || 0).toLocaleString('en-IN')} - ₹${(alt.salary_range.max || 0).toLocaleString('en-IN')}`
            : ''),
        growth_potential: alt.growth_rate || '',
        trends: alt.trends || null,
        is_accepted: response.is_accepted === true
          ? (response.accepted_career_title === alt.title ? true : null)
          : response.is_accepted === false ? false : null,
        job_openings: alt.job_openings || 0,
        avg_salary: alt.avg_salary || 0,
        source: response.source || '',
      })),
    ];
  }, []);

  useEffect(() => {
    fetchPredictions();
  }, []);

  const fetchPredictions = async () => {
    try {
      const response = await careerService.getLatestPrediction() as any;
      if (response?.primary_career) {
        setPredictions(mapPredictionResponse(response));
        setPredictionId(response.prediction_id || null);
        setPredictionSource(response.source || '');
        setPredictionTimestamp(response.timestamp || '');
      } else {
        setPredictions([]);
      }
    } catch (error: any) {
      if (error?.response?.status === 404 || error?.message?.includes('404')) {
        setPredictions([]);
      } else {
        console.error('Fetch error:', error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const generatePredictions = async () => {
    setIsGenerating(true);
    try {
      const response = await careerService.generatePredictions() as any;
      if (response?.primary_career) {
        const mapped = mapPredictionResponse(response);
        setPredictions(mapped);
        setPredictionId(response.prediction_id || null);
        setPredictionSource(response.source || '');
        setPredictionTimestamp(response.timestamp || '');
        toast({ title: 'Career predictions generated', description: 'Review your personalized career recommendations.' });
      } else {
        setPredictions([]);
        toast({ title: 'No predictions returned', description: 'Please complete your profile and try again.', variant: 'destructive' });
      }
    } catch (error) {
      console.error('Generate error:', error);
      toast({ title: 'Failed to generate predictions', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleViewInsights = async (prediction: CareerPrediction) => {
    setSelectedPrediction(prediction);
    setShowInsightsModal(true);
    setIsLoadingInsights(true);
    
    try {
      // Use real prediction UUID from backend, not synthetic local id ('primary'/'alt-0')
      if (!predictionId) throw new Error('no-uuid');
      const insights = await careerService.getCareerInsights(predictionId, prediction.predicted_career) as CareerInsights;
      setCareerInsights(insights);
    } catch (error) {
      // Graceful fallback: build sensible insights from what we already have
      const baseSalary = prediction.avg_salary || 1200000;
      const entrySalary = Math.max(Math.round(baseSalary * 0.75), 350000);
      const midSalary = Math.max(Math.round(baseSalary), entrySalary + 100000);
      const seniorSalary = Math.max(Math.round(baseSalary * 1.35), Math.round(midSalary * 1.2));
      const growthPercentage = Math.max(40, Math.round(((seniorSalary - entrySalary) / entrySalary) * 100));

      setCareerInsights({
        profile_match: {
          matching_skills: prediction.skills_matched || [],
          matching_experience: prediction.experience_matched || [],
          matching_education: prediction.education_matched || [],
          match_percentage: prediction.match_score,
        },
        market_data: {
          job_openings: prediction.job_openings || 15000,
          avg_salary: prediction.avg_salary || 1200000,
          salary_range: { min: 500000, max: 3000000 },
          top_companies: ['TCS', 'Infosys', 'Wipro', 'Google India', 'Microsoft India'],
          top_locations: ['Bangalore', 'Hyderabad', 'Pune', 'Mumbai', 'Remote'],
          demand_trend: 'rising',
        },
        trends: {
          current_trend: prediction.trends?.current || 'High demand in the current market',
          future_outlook: prediction.trends?.future || 'Expected to grow significantly',
          emerging_technologies: prediction.trends?.technologies || ['AI/ML', 'Cloud', 'DevOps'],
          industry_growth: 15,
        },
        career_path: {
          entry_roles: ['Junior Developer', 'Associate Engineer'],
          mid_roles: ['Senior Developer', 'Tech Lead'],
          senior_roles: ['Principal Engineer', 'Engineering Manager', 'CTO'],
          time_to_senior: '5-8 years',
        },
        salary_progression: {
          entry: entrySalary,
          mid: midSalary,
          senior: seniorSalary,
          growth_percentage: growthPercentage,
        },
        success_factors: [
          'Continuous learning and staying updated with trends',
          'Strong problem-solving skills',
          'Good communication and collaboration',
          'Building a strong portfolio/GitHub presence',
        ],
        challenges: [
          'Rapidly changing technology landscape',
          'Competitive job market at senior levels',
          'Work-life balance in high-pressure environments',
        ],
        day_in_life: "A typical day involves coding, code reviews, team meetings, and problem-solving. You'll collaborate with designers, product managers, and other engineers to build impactful products.",
      });
    } finally {
      setIsLoadingInsights(false);
    }
  };

  const handleAcceptCareer = async () => {
    if (!selectedPrediction || !predictionId) return;
    
    setIsAccepting(true);
    try {
      // Send the exact career title the user selected (could be alt career, not primary).
      await careerService.acceptPrediction(
        predictionId,
        feedback[selectedPrediction.id],
        selectedPrediction.predicted_career,
      ) as any;

      toast({ 
        title: 'Career path selected', 
        description: 'Your personalized learning path is being created...' 
      });

      setShowInsightsModal(false);
      
      setTimeout(() => {
        navigate('/learning', {
          state: {
            acceptedCareer: selectedPrediction.predicted_career,
            autoGenerate: true,
            // unique ID so Learning.tsx knows this is a brand-new accept event
            // even when the user comes back a second time in the same session
            generateId: Date.now(),
          }
        });
      }, 1000);
    } catch (error) {
      console.error('Accept error:', error);
      toast({ title: 'Failed to accept career', variant: 'destructive' });
    } finally {
      setIsAccepting(false);
    }
  };

  const handleReject = async (prediction: CareerPrediction) => {
    // For reject, use the real prediction UUID; fall back gracefully if not yet available
    const apiId = predictionId;
    try {
      if (apiId) {
        await careerService.rejectPrediction(apiId, feedback[prediction.id]);
      }
      setPredictions(prev => prev.map(p => 
        p.id === prediction.id ? { ...p, is_accepted: false } : p
      ));
      toast({ title: 'Feedback recorded', description: "We'll improve future recommendations." });
    } catch (error) {
      console.error('Reject error:', error);
    }
  };

  const handleContinueLearningPath = async (prediction: CareerPrediction) => {
    try {
      const res = await learningService.listEnrollments() as any;
      const data = res?.results ?? (Array.isArray(res) ? res : []);
      const active = (Array.isArray(data) ? data : []).find((item: any) =>
        ['enrolled', 'in_progress', 'paused'].includes(String(item?.status || '').toLowerCase())
      );

      const hasUsablePath = Boolean(active?.learning_path?.phases?.length);

      if (hasUsablePath) {
        navigate('/learning');
        return;
      }

      toast({
        title: 'No active path found',
        description: 'Generating your learning path for this career now...',
      });

      navigate('/learning', {
        state: {
          acceptedCareer: prediction.predicted_career,
          autoGenerate: true,
          generateId: Date.now(),
        },
      });
    } catch (error) {
      console.error('Continue learning path check failed:', error);
      navigate('/learning', {
        state: {
          acceptedCareer: prediction.predicted_career,
          autoGenerate: true,
          generateId: Date.now(),
        },
      });
    }
  };

  const formatSalary = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getDemandTrendIcon = (trend: string) => {
    switch (trend) {
      case 'rising': return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'declining': return <TrendingDown className="w-4 h-4 text-red-500" />;
      default: return <BarChart3 className="w-4 h-4 text-yellow-500" />;
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Career Predictions</h1>
            <p className="text-muted-foreground mt-1">
              Personalized career recommendations based on your profile, skills, and market trends
            </p>
          </div>
          <Button size="lg" onClick={generatePredictions} disabled={isGenerating} className="font-bold text-lg px-8 py-3 shadow-lg bg-gradient-to-r from-primary to-accent hover:from-accent hover:to-primary transition-all">
            {isGenerating ? (
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            ) : (
              <Zap className="w-5 h-5 mr-2" />
            )}
            {predictions.length > 0 ? 'Regenerate Predictions' : 'Generate My Career Predictions'}
          </Button>
        </motion.div>

        {predictions.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid lg:grid-cols-5 gap-10 items-start py-4"
          >
            {/* ── Left: headline + feature grid ───────────────────────── */}
            <div className="lg:col-span-3 space-y-7">
              {/* Headline */}
              <div>
                <h2 className="text-3xl font-bold leading-tight">
                  Discover Your{' '}
                  <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                    Ideal Career Path
                  </span>
                </h2>
                <p className="text-muted-foreground mt-3 text-base leading-relaxed max-w-lg">
                  Our AI engine cross-references your skills, experience, and education
                  against real-time market data to surface the most relevant career
                  matches — with salary benchmarks and growth projections.
                </p>
              </div>

              {/* Feature grid */}
              <div className="grid grid-cols-2 gap-3">
                {([
                  { icon: GraduationCap, label: 'Profile Analysis',       desc: 'Skills, education & experience', color: 'text-blue-500',    bg: 'bg-blue-500/10'    },
                  { icon: Activity,      label: 'Market Intelligence',     desc: 'Real-time demand & trends',     color: 'text-green-500',   bg: 'bg-green-500/10'   },
                  { icon: DollarSign,   label: 'Salary Benchmarking',     desc: 'Entry-to-senior pay ranges',    color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                  { icon: Building2,    label: 'Live Job Openings',        desc: 'Pulled from active listings',   color: 'text-purple-500',  bg: 'bg-purple-500/10'  },
                ] as const).map(({ icon: Icon, label, desc, color, bg }) => (
                  <div key={label} className="flex items-start gap-3 p-3.5 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                    <div className={`p-2 rounded-md ${bg} shrink-0`}>
                      <Icon className={`w-4 h-4 ${color}`} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

            </div>

            {/* ── Right: how it works timeline ────────────────────────── */}
            <div className="lg:col-span-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-5">How it works</p>
              <div className="space-y-0">
                {([
                  { step: '01', icon: GraduationCap, title: 'Profile Scan',      desc: 'We read your skills, education & work history.'         },
                  { step: '02', icon: LineChart,      title: 'Market Matching',   desc: 'Cross-referenced against 10,000+ live job postings.'   },
                  { step: '03', icon: Sparkles,       title: 'AI Scoring',        desc: 'Each career ranked with a confidence match score.'      },
                  { step: '04', icon: Rocket,         title: 'Personalised Plan', desc: 'A learning roadmap is built when you accept a path.'   },
                ] as const).map(({ step, icon: Icon, title, desc }, i) => (
                  <div key={step} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      {i < 3 && <div className="w-px flex-1 bg-border my-1 min-h-[20px]" />}
                    </div>
                    <div className="pb-5">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-bold text-muted-foreground">{step}</span>
                        <p className="text-sm font-semibold text-foreground">{title}</p>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Trust strip */}
              <div className="mt-2 p-4 rounded-xl border bg-muted/30 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">What you'll receive</p>
                {[
                  'Ranked career matches with % confidence',
                  'Salary range & growth projections',
                  'Skills you have vs. skills to develop',
                  'One-click personalised learning path',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-primary">{predictions.length}</p>
                  <p className="text-sm text-muted-foreground">Careers Matched</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-green-500/10 to-green-500/5">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-green-600">{predictions[0]?.match_score || 0}%</p>
                  <p className="text-sm text-muted-foreground">Top Match</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-blue-600">{predictions.reduce((sum, p) => sum + (p.job_openings || 0), 0).toLocaleString()}+</p>
                  <p className="text-sm text-muted-foreground">Job Openings</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-accent/10 to-accent/5">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-accent">
                    {predictions[0]?.avg_salary ? formatSalary(predictions[0].avg_salary) : '—'}
                  </p>
                  <p className="text-sm text-muted-foreground">Avg Salary</p>
                </CardContent>
              </Card>
            </div>

            {/* Predictions List */}
            {predictions.map((prediction, index) => (
              <motion.div
                key={prediction.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className={`border-2 transition-all overflow-hidden ${
                  prediction.is_accepted === true ? 'border-green-500 bg-green-500/5' :
                  prediction.is_accepted === false ? 'border-muted opacity-60' :
                  'border-border hover:border-primary/50'
                }`}>
                  {/* Top Badge */}
                  {index === 0 && prediction.is_accepted === null && (
                    <div className="bg-gradient-to-r from-primary to-accent text-white px-4 py-2 text-sm font-medium flex items-center justify-center gap-2">
                      <Star className="w-4 h-4" /> Best Match for Your Profile
                    </div>
                  )}
                  
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                      {/* Match Score Circle */}
                      <div className="flex-shrink-0">
                        <div className="relative w-28 h-28">
                          <svg className="w-full h-full -rotate-90">
                            <circle cx="56" cy="56" r="48" stroke="currentColor" strokeWidth="8" fill="none" className="text-muted" />
                            <circle
                              cx="56" cy="56" r="48"
                              stroke="currentColor" strokeWidth="8" fill="none"
                              strokeDasharray={`${prediction.match_score * 3.02} 302`}
                              className={prediction.match_score >= 80 ? 'text-green-500' : prediction.match_score >= 60 ? 'text-primary' : 'text-yellow-500'}
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-3xl font-bold">{prediction.match_score}%</span>
                            <span className="text-xs text-muted-foreground">Match</span>
                          </div>
                        </div>
                      </div>

                      {/* Main Content */}
                      <div className="flex-1 space-y-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="text-2xl font-bold flex items-center gap-2">
                              <Briefcase className="w-6 h-6 text-primary" />
                              {prediction.predicted_career}
                            </h3>
                            {prediction.is_accepted === true && (
                              <Badge className="mt-2 bg-green-500">
                                <CheckCircle2 className="w-3 h-3 mr-1" /> Your Selected Career Path
                              </Badge>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setExpandedId(expandedId === prediction.id ? null : prediction.id)}
                          >
                            {expandedId === prediction.id ? <ChevronUp /> : <ChevronDown />}
                          </Button>
                        </div>

                        {/* Why This Career - Quick Summary */}
                        <div className="bg-muted/50 rounded-lg p-4">
                          <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-primary" />
                            Why This Career Matches You
                          </h4>
                          <p className="text-sm text-muted-foreground">{prediction.reasoning}</p>
                        </div>

                        {/* Key Stats Row */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="flex items-center gap-2">
                            <div className="p-2 rounded-lg bg-green-500/10">
                              <DollarSign className="w-4 h-4 text-green-500" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold">{prediction.salary_range || '₹70K - ₹1.5L'}</p>
                              <p className="text-xs text-muted-foreground">Salary Range</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="p-2 rounded-lg bg-blue-500/10">
                              <Users className="w-4 h-4 text-blue-500" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold">{prediction.job_openings ? prediction.job_openings.toLocaleString() + '+' : '—'}</p>
                              <p className="text-xs text-muted-foreground">Open Jobs</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="p-2 rounded-lg bg-primary/10">
                              <TrendingUp className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold">{prediction.market_demand || 'High'}</p>
                              <p className="text-xs text-muted-foreground">Demand</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="p-2 rounded-lg bg-accent/10">
                              <Rocket className="w-4 h-4 text-accent" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold">{prediction.growth_potential || '+'}</p>
                              <p className="text-xs text-muted-foreground">Growth</p>
                            </div>
                          </div>
                        </div>

                        {/* Skills Match */}
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium">Your Matching Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {prediction.skills_matched?.slice(0, 6).map((skill) => (
                              <Badge key={skill} className="bg-green-500/10 text-green-600 border-green-500/30">
                                <CheckCircle2 className="w-3 h-3 mr-1" /> {skill}
                              </Badge>
                            ))}
                            {prediction.skills_to_develop?.slice(0, 3).map((skill) => (
                              <Badge key={skill} variant="outline" className="border-amber-500/50 text-amber-600">
                                <Target className="w-3 h-3 mr-1" /> Learn: {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        {/* Expanded Details */}
                        <AnimatePresence>
                          {expandedId === prediction.id && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="pt-4 border-t space-y-4"
                            >
                              {/* Trends */}
                              {prediction.trends && (
                                <div className="grid md:grid-cols-2 gap-4">
                                  <div className="p-4 rounded-lg bg-muted/30">
                                    <h4 className="font-medium mb-2 flex items-center gap-2">
                                      <BarChart3 className="w-4 h-4 text-primary" />
                                      Current Market Trend
                                    </h4>
                                    <p className="text-sm text-muted-foreground">{prediction.trends.current}</p>
                                  </div>
                                  <div className="p-4 rounded-lg bg-muted/30">
                                    <h4 className="font-medium mb-2 flex items-center gap-2">
                                      <Rocket className="w-4 h-4 text-accent" />
                                      Future Outlook
                                    </h4>
                                    <p className="text-sm text-muted-foreground">{prediction.trends.future}</p>
                                  </div>
                                </div>
                              )}

                              {/* Technologies */}
                              {prediction.trends?.technologies?.length > 0 && (
                                <div>
                                  <h4 className="font-medium mb-2">Emerging Technologies to Learn</h4>
                                  <div className="flex flex-wrap gap-2">
                                    {prediction.trends.technologies.map((tech) => (
                                      <Badge key={tech} variant="secondary">{tech}</Badge>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Growth Potential */}
                              <div className="p-4 rounded-lg bg-gradient-to-r from-primary/10 to-accent/10">
                                <h4 className="font-medium mb-2 flex items-center gap-2">
                                  <Award className="w-4 h-4" />
                                  Growth Potential
                                </h4>
                                <p className="text-sm text-muted-foreground">{prediction.growth_potential}</p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Actions */}
                        {prediction.is_accepted === null && (
                          <div className="pt-4 border-t space-y-4">
                            <Textarea
                              placeholder="Optional: Share your thoughts about this career..."
                              value={feedback[prediction.id] || ''}
                              onChange={(e) => setFeedback(prev => ({ ...prev, [prediction.id]: e.target.value }))}
                              className="h-20"
                            />
                            <div className="flex gap-3">
                              <Button 
                                onClick={() => handleViewInsights(prediction)} 
                                className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90"
                              >
                                <ArrowRight className="w-4 h-4 mr-2" />
                                View Full Insights & Accept
                              </Button>
                              <Button variant="outline" onClick={() => handleReject(prediction)}>
                                <XCircle className="w-4 h-4 mr-2" />
                                Not for me
                              </Button>
                            </div>
                          </div>
                        )}

                        {prediction.is_accepted === true && (
                          <Button
                            onClick={() => handleContinueLearningPath(prediction)}
                            className="mt-4"
                          >
                            Continue Learning Path
                            <ArrowRight className="w-4 h-4 ml-2" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Career Insights Modal */}
      <Dialog open={showInsightsModal} onOpenChange={setShowInsightsModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-primary" />
              {selectedPrediction?.predicted_career}
            </DialogTitle>
            <DialogDescription>
              Detailed insights to help you make an informed decision
            </DialogDescription>
          </DialogHeader>

          {isLoadingInsights ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : careerInsights && (
            <Tabs defaultValue="match" className="mt-4">
              <TabsList className="grid grid-cols-4 w-full">
                <TabsTrigger value="match">Profile Match</TabsTrigger>
                <TabsTrigger value="market">Job Market</TabsTrigger>
                <TabsTrigger value="salary">Salary & Growth</TabsTrigger>
                <TabsTrigger value="path">Career Path</TabsTrigger>
              </TabsList>

              {/* Profile Match Tab */}
              <TabsContent value="match" className="space-y-6 mt-6">
                <div className="text-center p-6 rounded-xl bg-gradient-to-br from-green-500/10 to-green-500/5">
                  <div className="text-5xl font-bold text-green-600 mb-2">
                    {careerInsights.profile_match.match_percentage}%
                  </div>
                  <p className="text-muted-foreground">Profile Match Score</p>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        Matching Skills
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-1">
                        {careerInsights.profile_match.matching_skills.map(skill => (
                          <Badge key={skill} variant="secondary" className="text-xs">{skill}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-blue-500" />
                        Relevant Experience
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="text-sm space-y-1">
                        {careerInsights.profile_match.matching_experience.map((exp, i) => (
                          <li key={i} className="text-muted-foreground">• {exp}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-purple-500" />
                        Education Match
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="text-sm space-y-1">
                        {careerInsights.profile_match.matching_education.map((edu, i) => (
                          <li key={i} className="text-muted-foreground">• {edu}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                <Card className="bg-gradient-to-r from-primary/5 to-accent/5">
                  <CardContent className="p-6">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Star className="w-5 h-5 text-yellow-500" />
                      Key Success Factors
                    </h4>
                    <ul className="space-y-2">
                      {careerInsights.success_factors.map((factor, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5" />
                          <span className="text-sm">{factor}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Job Market Tab */}
              <TabsContent value="market" className="space-y-6 mt-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="text-center">
                    <CardContent className="pt-6">
                      <Users className="w-8 h-8 mx-auto text-blue-500 mb-2" />
                      <p className="text-2xl font-bold">{careerInsights.market_data.job_openings.toLocaleString()}+</p>
                      <p className="text-xs text-muted-foreground">Open Positions</p>
                    </CardContent>
                  </Card>
                  <Card className="text-center">
                    <CardContent className="pt-6">
                      <DollarSign className="w-8 h-8 mx-auto text-green-500 mb-2" />
                      <p className="text-2xl font-bold">{formatSalary(careerInsights.market_data.avg_salary)}</p>
                      <p className="text-xs text-muted-foreground">Avg Salary</p>
                    </CardContent>
                  </Card>
                  <Card className="text-center">
                    <CardContent className="pt-6">
                      <TrendingUp className="w-8 h-8 mx-auto text-primary mb-2" />
                      <p className="text-2xl font-bold">+{careerInsights.trends.industry_growth}%</p>
                      <p className="text-xs text-muted-foreground">Industry Growth</p>
                    </CardContent>
                  </Card>
                  <Card className="text-center">
                    <CardContent className="pt-6">
                      {getDemandTrendIcon(careerInsights.market_data.demand_trend)}
                      <p className="text-2xl font-bold capitalize mt-2">{careerInsights.market_data.demand_trend}</p>
                      <p className="text-xs text-muted-foreground">Demand Trend</p>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Top Hiring Companies
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {careerInsights.market_data.top_companies.map(company => (
                          <Badge key={company} variant="outline">{company}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        Top Locations
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {careerInsights.market_data.top_locations.map(loc => (
                          <Badge key={loc} variant="secondary">{loc}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Rocket className="w-4 h-4" />
                      Emerging Technologies
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {careerInsights.trends.emerging_technologies.map(tech => (
                        <Badge key={tech} className="bg-primary/10 text-primary">{tech}</Badge>
                      ))}
                    </div>
                    <p className="mt-4 text-sm text-muted-foreground">
                      {careerInsights.trends.future_outlook}
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Salary & Growth Tab */}
              <TabsContent value="salary" className="space-y-6 mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Salary Progression</CardTitle>
                    <CardDescription>Expected salary growth over your career</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-end justify-between h-48 px-4">
                      <div className="flex flex-col items-center">
                        <div 
                          className="w-16 bg-gradient-to-t from-blue-500 to-blue-400 rounded-t-lg" 
                          style={{ height: `${(careerInsights.salary_progression.entry / Math.max(careerInsights.salary_progression.senior, 1)) * 150}px` }}
                        />
                        <p className="mt-2 font-bold">{formatSalary(careerInsights.salary_progression.entry)}</p>
                        <p className="text-xs text-muted-foreground">Entry Level</p>
                      </div>
                      <div className="flex flex-col items-center">
                        <div 
                          className="w-16 bg-gradient-to-t from-primary to-primary/80 rounded-t-lg" 
                          style={{ height: `${(careerInsights.salary_progression.mid / Math.max(careerInsights.salary_progression.senior, 1)) * 150}px` }}
                        />
                        <p className="mt-2 font-bold">{formatSalary(careerInsights.salary_progression.mid)}</p>
                        <p className="text-xs text-muted-foreground">Mid Level (3-5 yrs)</p>
                      </div>
                      <div className="flex flex-col items-center">
                        <div 
                          className="w-16 bg-gradient-to-t from-green-500 to-green-400 rounded-t-lg" 
                          style={{ height: '150px' }}
                        />
                        <p className="mt-2 font-bold">{formatSalary(careerInsights.salary_progression.senior)}</p>
                        <p className="text-xs text-muted-foreground">Senior (8+ yrs)</p>
                      </div>
                    </div>
                    <div className="mt-6 p-4 rounded-lg bg-green-500/10 text-center">
                      <p className="text-2xl font-bold text-green-600">+{careerInsights.salary_progression.growth_percentage}%</p>
                      <p className="text-sm text-muted-foreground">Potential salary growth over your career</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      A Day in the Life
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{careerInsights.day_in_life}</p>
                  </CardContent>
                </Card>

                <Card className="border-amber-500/50 bg-amber-500/5">
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Target className="w-4 h-4 text-amber-500" />
                      Potential Challenges
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {careerInsights.challenges.map((challenge, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-amber-500">•</span>
                          {challenge}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Career Path Tab */}
              <TabsContent value="path" className="space-y-6 mt-6">
                <div className="relative">
                  <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-500 via-primary to-green-500" />
                  
                  <div className="space-y-8">
                    <div className="relative pl-20">
                      <div className="absolute left-6 w-5 h-5 rounded-full bg-blue-500 border-4 border-background" />
                      <h4 className="font-semibold text-blue-600">Entry Level (0-2 years)</h4>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {careerInsights.career_path.entry_roles.map(role => (
                          <Badge key={role} variant="outline" className="border-blue-500/50">{role}</Badge>
                        ))}
                      </div>
                    </div>

                    <div className="relative pl-20">
                      <div className="absolute left-6 w-5 h-5 rounded-full bg-primary border-4 border-background" />
                      <h4 className="font-semibold text-primary">Mid Level (3-5 years)</h4>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {careerInsights.career_path.mid_roles.map(role => (
                          <Badge key={role} variant="outline" className="border-primary/50">{role}</Badge>
                        ))}
                      </div>
                    </div>

                    <div className="relative pl-20">
                      <div className="absolute left-6 w-5 h-5 rounded-full bg-green-500 border-4 border-background" />
                      <h4 className="font-semibold text-green-600">Senior Level (8+ years)</h4>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {careerInsights.career_path.senior_roles.map(role => (
                          <Badge key={role} variant="outline" className="border-green-500/50">{role}</Badge>
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">
                        Typical time to reach: {careerInsights.career_path.time_to_senior}
                      </p>
                    </div>
                  </div>
                </div>

                <Card className="bg-gradient-to-r from-primary/10 to-accent/10">
                  <CardContent className="p-6 text-center">
                    <BookOpen className="w-10 h-10 mx-auto text-primary mb-4" />
                    <h4 className="font-bold text-lg mb-2">Ready to Start Your Journey?</h4>
                    <p className="text-muted-foreground mb-4">
                      Accept this career path and we'll create a personalized learning roadmap 
                      based on your current skills and the skills needed for success.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}

          {/* Accept Button */}
          <div className="mt-6 pt-4 border-t flex gap-3">
            <Button 
              onClick={handleAcceptCareer} 
              className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90"
              disabled={isAccepting}
            >
              {isAccepting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Rocket className="w-4 h-4 mr-2" />
              )}
              Accept & Generate Learning Path
            </Button>
            <Button variant="outline" onClick={() => setShowInsightsModal(false)}>
              Keep Exploring
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default CareerPredictions;
