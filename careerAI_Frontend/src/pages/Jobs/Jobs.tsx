import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import apiClient from '@/lib/axios';
import { jobsService } from '@/services/jobs.service';
import { analyticsService } from '@/services/analytics.service';
import { careerService } from '@/services/career.service';
import {
  Briefcase,
  MapPin,
  Clock,
  IndianRupee,
  Building2,
  Search,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Globe,
  Home,
  Monitor,
  Send,
  Target,
  TrendingUp,
  Filter,
  GraduationCap,
  Plus,
  Trash2
} from 'lucide-react';

interface Job {
  id?: string;
  title: string;
  company: string;
  company_logo?: string;
  location: string;
  job_type: string;
  work_mode: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency?: string;
  description?: string;
  requirements?: string[];
  skills_required?: string[];
  experience_level?: string;
  posted_date?: string;
  apply_url?: string;
  source_url?: string;
  source?: string;           // "LinkedIn" | "Indeed" | "Glassdoor" | "JSearch" | "Mock"
}

interface JobApplication {
  id: string;
  company: string;
  position: string;
  status: string;
  applied_date: string;
  notes?: string;
  external_url?: string;
}

const DEFAULT_JOB_LOCATION = 'India';
const JOBS_CACHE_PREFIX = 'careerai.jobs.cache.v2';

const normalizeJobUrl = (rawUrl?: string): string | undefined => {
  if (!rawUrl) return undefined;

  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  try {
    return new URL(trimmed).toString();
  } catch {
    try {
      return new URL(`https://${trimmed}`).toString();
    } catch {
      return undefined;
    }
  }
};

const buildJobsCacheKey = (params: {
  query: string;
  location: string;
  jobType: string;
  workMode: string;
  experienceLevel: string;
  postedWithin: string;
}) => `${JOBS_CACHE_PREFIX}:${JSON.stringify(params)}`;

const Jobs = () => {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [savedJobs, setSavedJobs] = useState<string[]>([]);            // job IDs only (for fast lookup)
  const [savedJobRecords, setSavedJobRecords] = useState<Record<string, string>>({}); // jobId -> savedRecord.id
  const [acceptedCareer, setAcceptedCareer] = useState<string | null>(null);
  // Start in loading state so we don't flash the empty-state before profile loads
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState(DEFAULT_JOB_LOCATION);
  const [jobType, setJobType] = useState('all');
  const [workMode, setWorkMode] = useState('all');
  const [experienceLevel, setExperienceLevel] = useState('all');
  const [postedWithin, setPostedWithin] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  
  // Manual application dialog
  const [showAddApplication, setShowAddApplication] = useState(false);
  const [newApplication, setNewApplication] = useState({
    company: '',
    position: '',
    external_url: '',
    notes: ''
  });

  // ─── Initial page load ───────────────────────────────────────────

  useEffect(() => {
    // Independent data fetches
    fetchApplications();
    fetchSavedJobs();
    // Single fast search on load; use accepted career when available.
    loadProfileAndSearch();
  }, []);

  /** Load user career goal and refine the initial search. */
  const loadProfileAndSearch = async () => {
    let career = '';

    try {
      const predResult = await careerService.getPredictions();

      const predRes = predResult as { results?: Array<{ recommended_careers?: Array<{ title?: string }>; predicted_career?: string }> } | Array<{ recommended_careers?: Array<{ title?: string }>; predicted_career?: string }>;
      const list = Array.isArray(predRes) ? predRes : (predRes.results ?? []);
      const latest = list[0];
      if (latest) {
        const careers = latest.recommended_careers ?? [];
        career = careers[0]?.title ?? latest.predicted_career ?? '';
        if (career) {
          career = career.replace(/^(entry[- ]level|junior|senior|lead|principal)\s+/i, '').trim();
        }
        setAcceptedCareer(career || null);
      }
    } catch {
      // Ignore errors — doSearch will still run with its own fallback
    }

    await doSearch({ queryOverride: career || 'Software Developer' });
  };

  const fetchApplications = async () => {
    try {
      const data = await jobsService.getApplications() as { results?: JobApplication[] } | JobApplication[];
      const list = Array.isArray(data) ? data : (data.results ?? []);
      setApplications(list);
    } catch {
      setApplications([]);
    }
  };

  const fetchSavedJobs = async () => {
    try {
      const data = await jobsService.getSavedJobs() as { results?: Array<{ id: string; job?: { id?: string } }> } | Array<{ id: string; job?: { id?: string } }>;
      const list = Array.isArray(data) ? data : (data.results ?? []);
      // SavedJobSerializer returns { id (record), job: { id (posting), ... }, ... }
      const jobIds = list.map((s) => s.job?.id).filter(Boolean) as string[];
      const recordMap: Record<string, string> = {};
      list.forEach((s) => { if (s.job?.id) recordMap[s.job.id] = s.id; });
      setSavedJobs(jobIds);
      setSavedJobRecords(recordMap);
    } catch {
      setSavedJobs([]);
      setSavedJobRecords({});
    }
  };

  /**
   * Core search function.
   * queryOverride lets us pass freshly-loaded values and avoid stale state.
   */
  const doSearch = async ({
    queryOverride,
  }: { queryOverride?: string } = {}) => {
    const q = searchQuery || queryOverride || acceptedCareer || '';
    const normalizedLocation = location.trim();
    const effectiveLocation = normalizedLocation || DEFAULT_JOB_LOCATION;
    const cacheKey = buildJobsCacheKey({
      query: q,
      location: effectiveLocation,
      jobType,
      workMode,
      experienceLevel,
      postedWithin,
    });

    try {
      const cached = window.localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as { jobs?: Job[]; source?: string };
        if (parsed.source !== 'Fallback' && Array.isArray(parsed.jobs) && parsed.jobs.length > 0) {
          setJobs(parsed.jobs);
          setIsLoading(false);
        }
      } else {
        setIsLoading(true);
      }
    } catch {
      setIsLoading(true);
    }

    try {
      const requestBody = {
        query: q,
        location: effectiveLocation,
        job_type: jobType !== 'all' ? jobType : undefined,
        work_mode: workMode !== 'all' ? workMode : undefined,
        // JSearch API date_posted values: today | 3days | week | month
        date_posted: postedWithin !== 'all' ? postedWithin : 'week',
        experience_level: experienceLevel !== 'all' ? experienceLevel : undefined,
        num_pages: 1,
      };

      const response = await apiClient.post('/api/jobs/search/', requestBody) as { error?: string; jobs?: Job[]; source?: string };

      if (response?.error) throw new Error(response.error);

      let finalJobs = response?.jobs ?? [];
      let finalSource = response?.source ?? '';

      if (finalSource === 'Fallback' || finalJobs.length === 0) {
        const retryResponse = await apiClient.post('/api/jobs/search/', {
          ...requestBody,
          query: 'Developer',
          experience_level: undefined,
        }) as { error?: string; jobs?: Job[]; source?: string };

        if (retryResponse?.error) throw new Error(retryResponse.error);

        if ((retryResponse?.source ?? '') !== 'Fallback' && (retryResponse?.jobs?.length ?? 0) > 0) {
          finalJobs = retryResponse.jobs ?? [];
          finalSource = retryResponse.source ?? '';
        }
      }

      setJobs(finalJobs);

      if (finalSource !== 'Fallback' && finalJobs.length > 0) {
        try {
          window.localStorage.setItem(cacheKey, JSON.stringify({ jobs: finalJobs, source: finalSource, savedAt: Date.now() }));
        } catch {
          // Ignore cache write failures.
        }
      }
    } catch (error: unknown) {
      const hasVisibleJobs = jobs.length > 0;
      if (!hasVisibleJobs) {
        toast({ title: 'Search failed', description: (error as { message?: string })?.message ?? 'Please try again.', variant: 'destructive' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  /** Called when user clicks the Search button */
  const searchJobs = () => doSearch();
  const toggleSaveJob = async (job: Job) => {
    try {
      if (job.id && savedJobs.includes(job.id)) {
        // Unsave — must use the SavedJob record ID, not the job ID
        const recordId = savedJobRecords[job.id];
        if (!recordId) return;
        await jobsService.unsaveJob(recordId);
        setSavedJobs(prev => prev.filter(id => id !== job.id));
        setSavedJobRecords(prev => { const next = { ...prev }; delete next[job.id!]; return next; });
        toast({ title: 'Job unsaved' });
      } else if (job.id) {
        const saved = await jobsService.saveJob(job.id) as { id?: string };
        setSavedJobs(prev => [...prev, job.id!]);
        // Record the saved-record ID so we can unsave later
        if (saved?.id) {
          setSavedJobRecords(prev => ({ ...prev, [job.id!]: saved.id }));
        }
        toast({ title: 'Job saved!' });
      }
    } catch (error) {
      toast({ title: 'Failed to save job', variant: 'destructive' });
    }
  };

  const applyToJob = async (job: Job) => {
    try {
      const company = (job.company || '').trim() || 'Unknown Company';
      const position = (job.title || '').trim() || acceptedCareer || searchQuery || 'External Job Application';
      const externalUrl = normalizeJobUrl(job.apply_url || job.source_url);

      await jobsService.trackExternalApplication({
        company,
        position,
        external_url: externalUrl,
        status: 'submitted'
      });

      // Fire analytics in the background — errors here must NOT block the success flow
      analyticsService.logActivity({
        activity_type: 'job_application',
        description: `Applied to ${job.title} at ${job.company}`,
      }).catch(() => {});

      // Show success and refresh applications list regardless of analytics
      toast({ title: 'Application tracked!', description: 'Opening job application page...' });
      fetchApplications();

      if (externalUrl) {
        window.open(externalUrl, '_blank');
      }
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { error?: { message?: string }; detail?: string } }; message?: string })?.response?.data?.error?.message ||
        (error as { response?: { data?: { detail?: string } }; message?: string })?.response?.data?.detail ||
        (error as { message?: string })?.message ||
        'Failed to track application';
      toast({ title: 'Failed to track application', description: message, variant: 'destructive' });
    }
  };

  const addManualApplication = async () => {
    if (!newApplication.company || !newApplication.position) {
      toast({ title: 'Please fill company and position', variant: 'destructive' });
      return;
    }
    
    try {
      await jobsService.trackExternalApplication({
        company: newApplication.company,
        position: newApplication.position,
        external_url: newApplication.external_url || undefined,
        notes: newApplication.notes || undefined,
        status: 'submitted'
      });

      toast({ title: 'Application added!' });
      fetchApplications();
      setShowAddApplication(false);
      setNewApplication({ company: '', position: '', external_url: '', notes: '' });
    } catch (error) {
      toast({ title: 'Failed to add application', variant: 'destructive' });
    }
  };

  const updateApplicationStatus = async (appId: string, newStatus: string) => {
    try {
      await jobsService.updateApplication(appId, { status: newStatus });
      toast({ title: 'Status updated!' });
      fetchApplications();
    } catch (error) {
      toast({ title: 'Update failed', variant: 'destructive' });
    }
  };

  const deleteApplication = async (appId: string) => {
    try {
      await jobsService.deleteApplication(appId);
      toast({ title: 'Application deleted' });
      fetchApplications();
    } catch (error) {
      toast({ title: 'Delete failed', variant: 'destructive' });
    }
  };

  const formatSalary = (min?: number, max?: number, currency = 'INR') => {
    if (!min && !max) return 'Not disclosed';
    const locale = currency === 'INR' ? 'en-IN' : 'en-US';
    try {
      const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 });
      if (min && max) return `${formatter.format(min)} – ${formatter.format(max)}`;
      if (min) return `${formatter.format(min)}+`;
      return `Up to ${formatter.format(max!)}`;
    } catch {
      // Fallback for unsupported currencies
      if (min && max) return `${min.toLocaleString()} – ${max.toLocaleString()} ${currency}`;
      if (min) return `${min.toLocaleString()}+ ${currency}`;
      return `Up to ${max!.toLocaleString()} ${currency}`;
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Recently';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    if (diff < 7) return `${diff} days ago`;
    if (diff < 30) return `${Math.floor(diff / 7)} weeks ago`;
    return `${Math.floor(diff / 30)} months ago`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'bg-blue-500';
      case 'viewed': return 'bg-purple-500';
      case 'screening': return 'bg-indigo-500';
      case 'interviewing': return 'bg-yellow-500';
      case 'offer': return 'bg-green-500';
      case 'accepted': return 'bg-emerald-600';
      case 'rejected': return 'bg-red-500';
      case 'withdrawn': return 'bg-gray-400';
      default: return 'bg-gray-500';
    }
  };

  const remoteHybridJobs = jobs.filter(j => j.work_mode === 'remote' || j.work_mode === 'hybrid');
  const internships = jobs.filter(j => j.job_type?.toLowerCase().includes('intern'));

  const JobCard = ({ job }: { job: Job }) => {

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="hover:border-primary/50 transition-all">
          <CardContent className="p-5">
            <div className="flex items-start gap-4">
              {/* Company Logo */}
              <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                {job.company_logo ? (
                  <img src={job.company_logo} alt={job.company} className="w-full h-full object-cover" />
                ) : (
                  <Building2 className="w-7 h-7 text-muted-foreground" />
                )}
              </div>

              {/* Job Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-lg line-clamp-1">{job.title}</h3>
                    <p className="text-muted-foreground">{job.company}</p>
                  </div>
                  
                </div>

                {/* Meta Info */}
                <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> {job.location || 'Remote'}
                  </span>
                  <span className="flex items-center gap-1">
                    {job.work_mode === 'remote' ? <Globe className="w-4 h-4" /> : 
                     job.work_mode === 'hybrid' ? <Monitor className="w-4 h-4" /> : 
                     <Home className="w-4 h-4" />}
                    {job.work_mode || 'On-site'}
                  </span>
                  <span className="flex items-center gap-1">
                    <IndianRupee className="w-4 h-4" /> {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" /> {formatDate(job.posted_date)}
                  </span>
                  {/* Source badge – shows LinkedIn / Indeed / Glassdoor etc. */}
                  {job.source && job.source !== 'Mock' && (
                    <Badge variant="outline" className="text-xs border-blue-500/30 text-blue-600 dark:text-blue-400">
                      {job.source}
                    </Badge>
                  )}
                  {job.experience_level && (
                    <Badge variant="outline" className="text-xs">
                      {job.experience_level}
                    </Badge>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-4">
                  <Button size="sm" onClick={() => applyToJob(job)} className="flex-1">
                    <Send className="w-4 h-4 mr-1" /> Apply
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => toggleSaveJob(job)}>
                    {job.id && savedJobs.includes(job.id) ? (
                      <BookmarkCheck className="w-4 h-4" />
                    ) : (
                      <Bookmark className="w-4 h-4" />
                    )}
                  </Button>
                  {normalizeJobUrl(job.apply_url || job.source_url) && (
                    <Button size="sm" variant="outline" onClick={() => window.open(normalizeJobUrl(job.apply_url || job.source_url), '_blank')}>
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-display font-bold text-foreground">Jobs Portal</h1>
              <p className="text-muted-foreground mt-1">
                {acceptedCareer
                  ? `Real ${acceptedCareer} jobs from JSearch`
                  : 'Live jobs from JSearch'}
              </p>
            </div>
            <Dialog open={showAddApplication} onOpenChange={setShowAddApplication}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Plus className="w-4 h-4 mr-2" /> Track Application
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Track a Job Application</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Company *</Label>
                    <Input 
                      value={newApplication.company}
                      onChange={(e) => setNewApplication(prev => ({ ...prev, company: e.target.value }))}
                      placeholder="e.g., Google"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Position *</Label>
                    <Input 
                      value={newApplication.position}
                      onChange={(e) => setNewApplication(prev => ({ ...prev, position: e.target.value }))}
                      placeholder="e.g., Software Engineer"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Job URL (optional)</Label>
                    <Input 
                      value={newApplication.external_url}
                      onChange={(e) => setNewApplication(prev => ({ ...prev, external_url: e.target.value }))}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Notes (optional)</Label>
                    <Textarea 
                      value={newApplication.notes}
                      onChange={(e) => setNewApplication(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Any notes about this application..."
                    />
                  </div>
                  <Button onClick={addManualApplication} className="w-full">
                    Add Application
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>

        {/* Quick Stats */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-success/5 border-success/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-success/10">
                  <CheckCircle2 className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-success">{jobs.length}</p>
                  <p className="text-xs text-muted-foreground">Total Jobs</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-primary/5 border-primary/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Target className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">{remoteHybridJobs.length}</p>
                  <p className="text-xs text-muted-foreground">Remote/Hybrid</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <Send className="w-5 h-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{applications.length}</p>
                  <p className="text-xs text-muted-foreground">Applied</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <TrendingUp className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{applications.filter(a => a.status === 'interviewing').length}</p>
                  <p className="text-xs text-muted-foreground">Interviews</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <GraduationCap className="w-5 h-5 text-purple-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{internships.length}</p>
                  <p className="text-xs text-muted-foreground">Internships</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Search & Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="Job title, skills, or company..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    onKeyDown={(e) => e.key === 'Enter' && searchJobs()}
                  />
                </div>
                <div className="relative flex-1">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="City, country, or 'remote' (default: India)"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button onClick={searchJobs} disabled={isLoading}>
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
                  Search
                </Button>
                <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
                  <Filter className="w-4 h-4 mr-2" /> Filters
                </Button>
              </div>

              {/* Advanced Filters */}
              {showFilters && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t"
                >
                  <Select value={jobType} onValueChange={setJobType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Job Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="full-time">Full-time</SelectItem>
                      <SelectItem value="part-time">Part-time</SelectItem>
                      <SelectItem value="internship">Internship</SelectItem>
                      <SelectItem value="contract">Contract</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={workMode} onValueChange={setWorkMode}>
                    <SelectTrigger>
                      <SelectValue placeholder="Work Mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Modes</SelectItem>
                      <SelectItem value="remote">Remote</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                      <SelectItem value="onsite">On-site</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={experienceLevel} onValueChange={setExperienceLevel}>
                    <SelectTrigger>
                      <SelectValue placeholder="Experience" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Levels</SelectItem>
                      <SelectItem value="entry">Entry Level</SelectItem>
                      <SelectItem value="mid">Mid Level</SelectItem>
                      <SelectItem value="senior">Senior</SelectItem>
                      <SelectItem value="lead">Lead/Manager</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={postedWithin} onValueChange={setPostedWithin}>
                    <SelectTrigger>
                      <SelectValue placeholder="Posted" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any Time</SelectItem>
                      <SelectItem value="today">Last 24 hours</SelectItem>
                      <SelectItem value="3days">Last 3 days</SelectItem>
                      <SelectItem value="week">Past Week</SelectItem>
                      <SelectItem value="month">Past Month</SelectItem>
                    </SelectContent>
                  </Select>
                  
                </motion.div>
              )}
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All ({jobs.length})</TabsTrigger>
            <TabsTrigger value="applications">
              <Send className="w-4 h-4 mr-1" />
              My Applications ({applications.length})
            </TabsTrigger>
            <TabsTrigger value="saved">
              <Bookmark className="w-4 h-4 mr-1" />
              Saved
            </TabsTrigger>
          </TabsList>

          {/* All Jobs */}
          <TabsContent value="all" className="space-y-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-muted-foreground text-sm">
                  Fetching jobs from JSearch…
                </p>
              </div>
            ) : jobs.length === 0 ? (
              <Card className="py-12 text-center">
                <Briefcase className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Jobs Found</h3>
                <p className="text-muted-foreground mb-4">
                  Try a different search term or clear filters.
                </p>
                <Button onClick={() => doSearch()}>Retry Search</Button>
              </Card>
            ) : (
              <div className="grid gap-4">
                {jobs.map((job, i) => <JobCard key={i} job={job} />)}
              </div>
            )}
          </TabsContent>

          {/* Applications Tab */}
          <TabsContent value="applications" className="space-y-4">
            {applications.length === 0 ? (
              <Card className="py-16 text-center">
                <Send className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No applications yet</h3>
                <p className="text-muted-foreground mb-4">Start applying to jobs or track your applications manually</p>
                <Button onClick={() => setShowAddApplication(true)}>
                  <Plus className="w-4 h-4 mr-2" /> Add Application
                </Button>
              </Card>
            ) : (
              <div className="space-y-3">
                {applications.map((app) => (
                  <Card key={app.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{app.position}</h4>
                            <Badge className={getStatusColor(app.status)}>{app.status}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{app.company}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Applied {formatDate(app.applied_date)}
                          </p>
                          {app.notes && (
                            <p className="text-xs text-muted-foreground mt-1 italic">Notes: {app.notes}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Select value={app.status} onValueChange={(val) => { if (val !== app.status) updateApplicationStatus(app.id, val); }}>
                            <SelectTrigger className="w-[130px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="submitted">Applied</SelectItem>
                              <SelectItem value="viewed">Viewed</SelectItem>
                              <SelectItem value="screening">Screening</SelectItem>
                              <SelectItem value="interviewing">Interviewing</SelectItem>
                              <SelectItem value="offer">Offer</SelectItem>
                              <SelectItem value="accepted">Accepted</SelectItem>
                              <SelectItem value="rejected">Rejected</SelectItem>
                              <SelectItem value="withdrawn">Withdrawn</SelectItem>
                            </SelectContent>
                          </Select>
                          {app.external_url && (
                            <Button size="icon" variant="ghost" onClick={() => window.open(app.external_url!, '_blank')}>
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          )}
                          <Button size="icon" variant="ghost" onClick={() => deleteApplication(app.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Saved Jobs */}
          <TabsContent value="saved" className="space-y-4">
            {savedJobs.length === 0 ? (
              <Card className="py-12 text-center">
                <Bookmark className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No saved jobs</h3>
                <p className="text-muted-foreground">Save jobs to view them later</p>
              </Card>
            ) : (
              <div className="grid gap-4">
                {jobs.filter(j => j.id && savedJobs.includes(j.id)).map((job, i) => (
                  <JobCard key={i} job={job} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Jobs;