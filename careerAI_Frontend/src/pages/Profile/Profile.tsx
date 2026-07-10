import type { Certification } from '@/types/api.types';
import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { profileService } from '@/services/profile.service';
import {
  Mail,
  Phone,
  MapPin,
  Briefcase,
  GraduationCap,
  Plus,
  Pencil,
  Trash2,
  Github,
  Linkedin,
  Globe,
  Save,
  Loader2,
  X,
  Camera,
  Award,
  Languages,
  FolderGit2,
  Link2,
  CheckCircle2,
} from 'lucide-react';

/* ─────────────────────── Constants ─────────────────────── */

const DEGREE_TYPES = [
  { value: 'high_school', label: 'High School' },
  { value: 'associate', label: 'Associate Degree' },
  { value: 'bachelor', label: "Bachelor's Degree" },
  { value: 'master', label: "Master's Degree" },
  { value: 'doctorate', label: 'Doctorate (Ph.D.)' },
  { value: 'professional', label: 'Professional Degree' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'other', label: 'Other' },
];

const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'internship', label: 'Internship' },
  { value: 'apprenticeship', label: 'Apprenticeship' },
  { value: 'self_employed', label: 'Self-employed' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'other', label: 'Other' },
];

const WORK_LOCATION_TYPES = [
  { value: 'onsite', label: 'On-site' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
];

const EXPERIENCE_LEVELS = [
  { value: 'student', label: 'Student' },
  { value: 'entry', label: 'Entry Level (0–2 yrs)' },
  { value: 'mid', label: 'Mid Level (2–5 yrs)' },
  { value: 'senior', label: 'Senior Level (5–10 yrs)' },
  { value: 'lead', label: 'Lead / Manager (10+ yrs)' },
  { value: 'executive', label: 'Executive' },
];

/* ─────────────────────── Types ─────────────────────── */

interface Education {
  id: string;
  institution_name: string;
  degree_type: string;
  degree_type_display: string;
  degree_name: string;
  field_of_study: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_verified: boolean;
  gpa?: number;
  gpa_scale?: string;
  description?: string;
  location?: string;
  institution_url?: string;
}

interface Experience {
  id: string;
  company_name: string;
  job_title: string;
  employment_type: string;
  employment_type_display: string;
  work_location_type?: string;
  location: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_verified: boolean;
  duration_months?: number;
  description?: string;
}

interface Language {
  id: string;
  language_name: string;
  language_code?: string;
  proficiency?: string;
  is_native?: boolean;
}

interface Project {
  id: string;
  title: string;
  description?: string;
  project_url?: string;
  technologies?: string[];
  start_date?: string;
  end_date?: string;
}

interface SocialLink {
  id: string;
  platform: string;
  url: string;
}

interface ProfileState {
  first_name: string;
  last_name: string;
  phone: string;
  location: string;
  bio: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
  experience_level: string;
  skills: Array<string | Record<string, unknown>>;
  interests: string[];
  certifications: Certification[];
  languages: Language[];
  projects: Project[];
  social_links: SocialLink[];
  profile_picture_url?: string;
}

const EMPTY_PROFILE: ProfileState = {
  first_name: '',
  last_name: '',
  phone: '',
  location: '',
  bio: '',
  linkedin_url: '',
  github_url: '',
  portfolio_url: '',
  experience_level: '',
  skills: [],
  interests: [],
  certifications: [],
  languages: [],
  projects: [],
  social_links: [],
};

/* ─────────────────────── Component ─────────────────────── */

const Profile = () => {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const [picturePreview, setPicturePreview] = useState<string | null>(null);

  const [completeness, setCompleteness] = useState<{
    overall_score: number;
    sections: Record<string, { score: number; max_score: number; items: string[] }>;
    missing_sections: string[];
    suggestions: string[];
  } | null>(null);

  // Snapshots for cancel revert
  const origProfile = useRef<ProfileState>(EMPTY_PROFILE);
  const origEducation = useRef<Education[]>([]);
  const origExperience = useRef<Experience[]>([]);

  // Modal state
  const [showEduModal, setShowEduModal] = useState(false);
  const [showExpModal, setShowExpModal] = useState(false);
  const [eduForm, setEduForm] = useState<Partial<Education>>({});
  const [expForm, setExpForm] = useState<Partial<Experience>>({});
  const [isEduSaving, setIsEduSaving] = useState(false);
  const [isExpSaving, setIsExpSaving] = useState(false);

  const [profile, setProfile] = useState<ProfileState>(EMPTY_PROFILE);
  const [education, setEducation] = useState<Education[]>([]);
  const [experience, setExperience] = useState<Experience[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [newInterest, setNewInterest] = useState('');

  /* ─── Data Fetch ─── */

  const fetchProfileData = async () => {
    setIsLoading(true);
    try {
      const [profileRes, completenessRes] = await Promise.allSettled([
        profileService.getProfile(),
        profileService.getProfileCompleteness(),
      ]);

      if (profileRes.status === 'fulfilled' && profileRes.value) {
        const d = profileRes.value as unknown as Record<string, unknown>;
        const built: ProfileState = {
          first_name: (d.first_name as string) ?? '',
          last_name: (d.last_name as string) ?? '',
          phone: (d.phone as string) ?? '',
          location: (d.location as string) ?? '',
          bio: (d.bio as string) ?? '',
          linkedin_url: (d.linkedin_url as string) ?? '',
          github_url: (d.github_url as string) ?? '',
          portfolio_url: (d.portfolio_url as string) ?? '',
          experience_level: (d.experience_level as string) ?? '',
          skills: Array.isArray(d.skills) ? (d.skills as Array<string | Record<string, unknown>>) : [],
          interests: Array.isArray(d.interests) ? (d.interests as string[]) : [],
          certifications: Array.isArray(d.certifications) ? (d.certifications as Certification[]) : [],
          languages: Array.isArray(d.languages) ? (d.languages as Language[]) : [],
          projects: Array.isArray(d.projects) ? (d.projects as Project[]) : [],
          social_links: Array.isArray(d.social_links) ? (d.social_links as SocialLink[]) : [],
          profile_picture_url: (d.profile_picture_url as string | undefined),
        };
        setProfile(built);
        const edu = Array.isArray(d.education) ? (d.education as Education[]) : [];
        const exp = Array.isArray(d.experience) ? (d.experience as Experience[]) : [];
        setEducation(edu);
        setExperience(exp);
      }

      if (completenessRes.status === 'fulfilled' && completenessRes.value) {
        setCompleteness(completenessRes.value as typeof completeness);
      }
    } catch {
      toast({ variant: 'destructive', title: 'Failed to load profile data' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchProfileData(); }, []);

  /* ─── Picture Upload ─── */

  const handlePictureChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setPicturePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    setIsUploadingPicture(true);
    try {
      await profileService.uploadProfilePicture(file);
      toast({ title: 'Profile picture updated!' });
      if (refreshUser) await refreshUser();
    } catch {
      toast({ variant: 'destructive', title: 'Failed to upload picture' });
      setPicturePreview(null);
    } finally {
      setIsUploadingPicture(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  /* ─── Edit / Cancel / Save ─── */

  const handleEdit = () => {
    origProfile.current = { ...profile, skills: [...profile.skills], interests: [...profile.interests] };
    origEducation.current = [...education];
    origExperience.current = [...experience];
    setIsEditing(true);
  };

  const handleCancel = () => {
    setProfile(origProfile.current);
    setEducation(origEducation.current);
    setExperience(origExperience.current);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!profile.first_name.trim() || !profile.last_name.trim()) {
      toast({ variant: 'destructive', title: 'First name and last name are required' });
      return;
    }
    setIsSaving(true);
    try {
      const skillsPayload = profile.skills
        .map(s => (typeof s === 'object' ? (s as Record<string, unknown>).skill_name as string : s as string))
        .filter(Boolean);

      const eduPayload = education
        .filter(e => e.institution_name?.trim() && e.start_date)
        .map(e => ({
          institution_name: e.institution_name,
          degree_type: e.degree_type || 'bachelor',
          degree_name: e.degree_name || '',
          field_of_study: e.field_of_study || '',
          start_date: e.start_date,
          end_date: e.is_current ? null : (e.end_date || null),
          is_current: e.is_current,
          gpa: e.gpa ?? null,
          description: e.description || '',
          location: e.location || '',
        }));

      const expPayload = experience
        .filter(e => e.company_name?.trim() && e.job_title?.trim() && e.start_date)
        .map(e => ({
          company_name: e.company_name,
          job_title: e.job_title,
          employment_type: e.employment_type || 'full_time',
          work_location_type: e.work_location_type || 'onsite',
          location: e.location || '',
          start_date: e.start_date,
          end_date: e.is_current ? null : (e.end_date || null),
          is_current: e.is_current,
          description: e.description || '',
        }));

      const payload = {
        first_name: profile.first_name.trim(),
        last_name: profile.last_name.trim(),
        phone: profile.phone || '',
        location: profile.location || '',
        bio: profile.bio || '',
        linkedin_url: profile.linkedin_url || '',
        github_url: profile.github_url || '',
        portfolio_url: profile.portfolio_url || '',
        experience_level: profile.experience_level || '',
        skills: skillsPayload,
        interests: profile.interests.filter(Boolean),
        certifications: (profile.certifications ?? [])
          .filter(c => c.name?.trim())
          .map(c => ({
            name: c.name,
            issuing_organization: c.issuing_organization || '',
            credential_id: c.credential_id || '',
            credential_url: c.credential_url || '',
            issue_date: c.issue_date || null,
            expiry_date: c.expiry_date || null,
            does_not_expire: c.does_not_expire ?? false,
          })),
        languages: (profile.languages ?? [])
          .filter(l => l.language_name?.trim())
          .map(l => ({
            language_name: l.language_name,
            language_code: l.language_code || l.language_name.toLowerCase().replace(/\s+/g, '_').slice(0, 10),
            proficiency: l.proficiency || '',
            is_native: l.is_native ?? false,
          })),
        projects: (profile.projects ?? [])
          .filter(p => p.title?.trim())
          .map(p => ({
            title: p.title,
            description: p.description || '',
            project_url: p.project_url || '',
            technologies: Array.isArray(p.technologies) ? p.technologies : [],
            start_date: p.start_date || null,
            end_date: p.end_date || null,
          })),
        social_links: (profile.social_links ?? [])
          .filter(s => s.platform?.trim() && s.url?.trim())
          .map(s => ({ platform: s.platform, url: s.url })),
        education: eduPayload,
        experience: expPayload,
      };

      await profileService.updateProfile(payload);
      await fetchProfileData();
      toast({ title: 'Profile updated successfully!' });
      setIsEditing(false);
    } catch (error: unknown) {
      const err = error as Record<string, unknown>;
      const resp = err?.response as Record<string, unknown> | undefined;
      const errBody = resp?.data as Record<string, unknown> | undefined;
      const msg =
        (errBody?.error as Record<string, unknown>)?.message as string
        ?? (errBody?.detail as string)
        ?? String(error);
      console.error('[Profile Save]', errBody ?? error);
      toast({ variant: 'destructive', title: 'Failed to save profile', description: msg });
    } finally {
      setIsSaving(false);
    }
  };

  /* ─── Skills / Interests ─── */

  const addSkill = () => {
    const s = newSkill.trim();
    if (!s) return;
    const existing = profile.skills.map(x => typeof x === 'object' ? (x as Record<string, unknown>).skill_name as string : x as string);
    if (existing.includes(s)) return;
    setProfile(p => ({ ...p, skills: [...p.skills, s] }));
    setNewSkill('');
  };

  const removeSkill = (name: string) =>
    setProfile(p => ({
      ...p,
      skills: p.skills.filter(s =>
        typeof s === 'object' ? (s as Record<string, unknown>).skill_name !== name : s !== name),
    }));

  const addInterest = () => {
    const i = newInterest.trim();
    if (!i || profile.interests.includes(i)) return;
    setProfile(p => ({ ...p, interests: [...p.interests, i] }));
    setNewInterest('');
  };

  const removeInterest = (i: string) =>
    setProfile(p => ({ ...p, interests: p.interests.filter(x => x !== i) }));

  /* ─── Education CRUD (individual save to dedicated endpoint) ─── */

  const handleEduSave = async () => {
    if (!eduForm.institution_name?.trim()) {
      toast({ variant: 'destructive', title: 'Institution name is required' }); return;
    }
    if (!eduForm.start_date) {
      toast({ variant: 'destructive', title: 'Start date is required' }); return;
    }
    setIsEduSaving(true);
    try {
      const data = {
        institution_name: eduForm.institution_name,
        degree_type: eduForm.degree_type || 'bachelor',
        degree_name: eduForm.degree_name || '',
        field_of_study: eduForm.field_of_study || '',
        start_date: eduForm.start_date,
        end_date: eduForm.is_current ? null : (eduForm.end_date || null),
        is_current: eduForm.is_current ?? false,
        gpa: eduForm.gpa ?? null,
        description: eduForm.description || '',
        location: eduForm.location || '',
      };
      if (eduForm.id) {
        await profileService.education.update(eduForm.id, data);
        setEducation(prev => prev.map(e => e.id === eduForm.id ? { ...e, ...data, id: e.id } as Education : e));
      } else {
        const res = await profileService.education.create(data);
        setEducation(prev => [...prev, (res?.data ?? res) as Education]);
      }
      setShowEduModal(false);
      setEduForm({});
      toast({ title: 'Education saved!' });
    } catch (error: unknown) {
      const err = error as Record<string, unknown>;
      const msg = ((err?.response as Record<string, unknown>)?.data as Record<string, unknown>)?.error as string ?? 'Failed to save';
      toast({ variant: 'destructive', title: String(msg) });
    } finally {
      setIsEduSaving(false);
    }
  };

  const deleteEducation = async (id: string) => {
    try {
      await profileService.education.delete(id);
      setEducation(prev => prev.filter(e => e.id !== id));
      toast({ title: 'Education removed' });
    } catch {
      toast({ variant: 'destructive', title: 'Failed to delete' });
    }
  };

  /* ─── Experience CRUD ─── */

  const handleExpSave = async () => {
    if (!expForm.company_name?.trim() || !expForm.job_title?.trim()) {
      toast({ variant: 'destructive', title: 'Company and job title are required' }); return;
    }
    if (!expForm.start_date) {
      toast({ variant: 'destructive', title: 'Start date is required' }); return;
    }
    setIsExpSaving(true);
    try {
      const data = {
        company_name: expForm.company_name,
        job_title: expForm.job_title,
        employment_type: expForm.employment_type || 'full_time',
        work_location_type: expForm.work_location_type || 'onsite',
        location: expForm.location || '',
        start_date: expForm.start_date,
        end_date: expForm.is_current ? null : (expForm.end_date || null),
        is_current: expForm.is_current ?? false,
        description: expForm.description || '',
      };
      if (expForm.id) {
        await profileService.experience.update(expForm.id, data);
        setExperience(prev => prev.map(e => e.id === expForm.id ? { ...e, ...data, id: e.id } as Experience : e));
      } else {
        const res = await profileService.experience.create(data);
        setExperience(prev => [...prev, (res?.data ?? res) as Experience]);
      }
      setShowExpModal(false);
      setExpForm({});
      toast({ title: 'Experience saved!' });
    } catch (error: unknown) {
      const err = error as Record<string, unknown>;
      const msg = ((err?.response as Record<string, unknown>)?.data as Record<string, unknown>)?.error as string ?? 'Failed to save';
      toast({ variant: 'destructive', title: String(msg) });
    } finally {
      setIsExpSaving(false);
    }
  };

  const deleteExperience = async (id: string) => {
    try {
      await profileService.experience.delete(id);
      setExperience(prev => prev.filter(e => e.id !== id));
      toast({ title: 'Experience removed' });
    } catch {
      toast({ variant: 'destructive', title: 'Failed to delete' });
    }
  };

  /* ─── Completeness ─── */

  const score = completeness?.overall_score ?? 0;
  const scoreLabel = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Getting Started';
  const scoreColor = score >= 80 ? 'text-green-500' : score >= 60 ? 'text-blue-500' : score >= 40 ? 'text-yellow-500' : 'text-orange-500';

  /* ─── Render ─── */

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  const avatarSrc = picturePreview ?? profile.profile_picture_url ?? (user as unknown as Record<string, unknown>)?.profile_picture as string ?? '';

  return (
    <>
      <DashboardLayout>
        <div className="space-y-6">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-display font-bold">My Profile</h1>
              <p className="text-muted-foreground">Manage your personal information and career details</p>
            </div>
            <div className="flex gap-2">
              {isEditing ? (
                <>
                  <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
                    <X className="w-4 h-4 mr-2" /> Cancel
                  </Button>
                  <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving
                      ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</>
                      : <><Save className="w-4 h-4 mr-2" />Save Changes</>}
                  </Button>
                </>
              ) : (
                <Button onClick={handleEdit}>
                  <Pencil className="w-4 h-4 mr-2" /> Edit Profile
                </Button>
              )}
            </div>
          </div>

          {/* Completeness */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">
                  Profile Completeness —{' '}
                  <span className={scoreColor}>{scoreLabel}</span>
                </span>
                <span className={`text-sm font-bold ${scoreColor}`}>{score}%</span>
              </div>
              <Progress value={score} className="h-2" />
              {completeness?.suggestions?.[0] && (
                <p className="text-xs text-muted-foreground mt-2">💡 {completeness.suggestions[0]}</p>
              )}
              {completeness?.sections && Object.keys(completeness.sections).length > 0 && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {Object.entries(completeness.sections).map(([key, val]) => {
                    const pct = val.max_score > 0 ? Math.round((val.score / val.max_score) * 100) : 0;
                    return (
                      <div key={key} className="text-center">
                        <div className="text-xs text-muted-foreground capitalize">{key.replace(/_/g, ' ')}</div>
                        <div className={`text-sm font-semibold ${pct >= 100 ? 'text-green-500' : 'text-muted-foreground'}`}>
                          {pct}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Sidebar */}
            <Card className="lg:col-span-1 self-start">
              <CardContent className="p-6 text-center">
                <div className="relative inline-block mb-4">
                  <Avatar className="w-24 h-24 border-4 border-accent/20">
                    <AvatarImage src={avatarSrc} />
                    <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                      {profile.first_name?.[0]}{profile.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <button
                    className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1.5 shadow hover:bg-primary/80 transition"
                    onClick={() => fileInputRef.current?.click()}
                    title="Change profile picture"
                    disabled={isUploadingPicture}
                    type="button"
                  >
                    {isUploadingPicture
                      ? <Loader2 className="w-3 h-3 animate-spin" />
                      : <Camera className="w-3 h-3" />}
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePictureChange} />
                </div>

                <h2 className="text-xl font-semibold">{profile.first_name} {profile.last_name}</h2>
                {profile.experience_level && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {EXPERIENCE_LEVELS.find(e => e.value === profile.experience_level)?.label ?? profile.experience_level}
                  </p>
                )}

                <div className="mt-4 space-y-2 text-sm text-left">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="w-4 h-4 shrink-0" />
                    <span className="truncate">{user?.email}</span>
                  </div>
                  {profile.phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="w-4 h-4 shrink-0" /><span>{profile.phone}</span>
                    </div>
                  )}
                  {profile.location && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="w-4 h-4 shrink-0" /><span>{profile.location}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t space-y-2">
                  {profile.linkedin_url && (
                    <a
                      href={profile.linkedin_url.startsWith('http') ? profile.linkedin_url : `https://${profile.linkedin_url}`}
                      target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition"
                    ><Linkedin className="w-4 h-4" /> LinkedIn</a>
                  )}
                  {profile.github_url && (
                    <a
                      href={profile.github_url.startsWith('http') ? profile.github_url : `https://${profile.github_url}`}
                      target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition"
                    ><Github className="w-4 h-4" /> GitHub</a>
                  )}
                  {profile.portfolio_url && (
                    <a
                      href={profile.portfolio_url.startsWith('http') ? profile.portfolio_url : `https://${profile.portfolio_url}`}
                      target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition"
                    ><Globe className="w-4 h-4" /> Portfolio</a>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <div className="lg:col-span-2">
              <Tabs defaultValue="about" className="w-full">
                <TabsList className="flex flex-wrap h-auto gap-1 mb-1">
                  <TabsTrigger value="about">About</TabsTrigger>
                  <TabsTrigger value="experience">
                    <Briefcase className="w-3.5 h-3.5 mr-1" />Experience
                  </TabsTrigger>
                  <TabsTrigger value="education">
                    <GraduationCap className="w-3.5 h-3.5 mr-1" />Education
                  </TabsTrigger>
                  <TabsTrigger value="skills">Skills</TabsTrigger>
                  <TabsTrigger value="certifications">
                    <Award className="w-3.5 h-3.5 mr-1" />Certs
                  </TabsTrigger>
                  <TabsTrigger value="languages">
                    <Languages className="w-3.5 h-3.5 mr-1" />Languages
                  </TabsTrigger>
                  <TabsTrigger value="projects">
                    <FolderGit2 className="w-3.5 h-3.5 mr-1" />Projects
                  </TabsTrigger>
                  <TabsTrigger value="social">
                    <Link2 className="w-3.5 h-3.5 mr-1" />Links
                  </TabsTrigger>
                </TabsList>

                {/* ── About ── */}
                <TabsContent value="about">
                  <Card>
                    <CardHeader><CardTitle>About Me</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                      {isEditing ? (
                        <>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>First Name *</Label>
                              <Input value={profile.first_name} onChange={e => setProfile(p => ({ ...p, first_name: e.target.value }))} />
                            </div>
                            <div className="space-y-2">
                              <Label>Last Name *</Label>
                              <Input value={profile.last_name} onChange={e => setProfile(p => ({ ...p, last_name: e.target.value }))} />
                            </div>
                            <div className="space-y-2">
                              <Label>Phone</Label>
                              <Input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} placeholder="+1 (555) 000-0000" />
                            </div>
                            <div className="space-y-2">
                              <Label>Location</Label>
                              <Input value={profile.location} onChange={e => setProfile(p => ({ ...p, location: e.target.value }))} placeholder="City, Country" />
                            </div>
                            <div className="space-y-2">
                              <Label>Experience Level</Label>
                              <Select
                                value={profile.experience_level || ''}
                                onValueChange={v => setProfile(p => ({ ...p, experience_level: v }))}
                              >
                                <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                                <SelectContent>
                                  {EXPERIENCE_LEVELS.map(l => (
                                    <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>LinkedIn URL</Label>
                              <Input value={profile.linkedin_url} onChange={e => setProfile(p => ({ ...p, linkedin_url: e.target.value }))} placeholder="https://linkedin.com/in/..." />
                            </div>
                            <div className="space-y-2">
                              <Label>GitHub URL</Label>
                              <Input value={profile.github_url} onChange={e => setProfile(p => ({ ...p, github_url: e.target.value }))} placeholder="https://github.com/..." />
                            </div>
                            <div className="space-y-2">
                              <Label>Portfolio URL</Label>
                              <Input value={profile.portfolio_url} onChange={e => setProfile(p => ({ ...p, portfolio_url: e.target.value }))} placeholder="https://yoursite.com" />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label>Bio</Label>
                            <Textarea
                              value={profile.bio}
                              onChange={e => setProfile(p => ({ ...p, bio: e.target.value }))}
                              rows={4}
                              placeholder="Tell us about yourself, your background and what you're passionate about..."
                            />
                          </div>
                        </>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-muted-foreground leading-relaxed">
                            {profile.bio || 'No bio added yet. Click Edit Profile to add one.'}
                          </p>
                          {profile.experience_level && (
                            <div>
                              <span className="text-sm font-medium">Experience Level: </span>
                              <Badge variant="secondary">
                                {EXPERIENCE_LEVELS.find(e => e.value === profile.experience_level)?.label ?? profile.experience_level}
                              </Badge>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ── Experience ── */}
                <TabsContent value="experience" className="space-y-4">
                  {isEditing && (
                    <Button size="sm" variant="outline" onClick={() => { setExpForm({}); setShowExpModal(true); }}>
                      <Plus className="w-4 h-4 mr-1" /> Add Experience
                    </Button>
                  )}
                  {experience.length === 0 ? (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <Briefcase className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">No experience added yet</p>
                        {isEditing && (
                          <Button size="sm" variant="outline" className="mt-4" onClick={() => { setExpForm({}); setShowExpModal(true); }}>
                            <Plus className="w-4 h-4 mr-1" /> Add Experience
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ) : experience.map(exp => (
                    <Card key={exp.id}>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold">{exp.job_title}</div>
                            <div className="text-accent font-medium">{exp.company_name}</div>
                            <div className="text-sm text-muted-foreground">
                              {exp.location && `${exp.location} · `}
                              {exp.start_date && new Date(exp.start_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                              {' – '}
                              {exp.is_current
                                ? <span className="text-green-500 font-medium">Present</span>
                                : exp.end_date && new Date(exp.end_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {exp.employment_type_display && (
                                <Badge variant="outline" className="text-xs">{exp.employment_type_display}</Badge>
                              )}
                              {exp.work_location_type && (
                                <Badge variant="outline" className="text-xs capitalize">{exp.work_location_type}</Badge>
                              )}
                              {exp.duration_months != null && exp.duration_months > 0 && (
                                <span className="text-xs text-muted-foreground">
                                  {exp.duration_months < 12
                                    ? `${exp.duration_months} mo`
                                    : `${Math.round(exp.duration_months / 12 * 10) / 10} yrs`}
                                </span>
                              )}
                              {exp.is_verified && (
                                <Badge className="text-xs bg-green-500/10 text-green-600 border-green-200">
                                  <CheckCircle2 className="w-3 h-3 mr-1" />Verified
                                </Badge>
                              )}
                            </div>
                            {exp.description && (
                              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{exp.description}</p>
                            )}
                          </div>
                          {isEditing && (
                            <div className="flex gap-1 shrink-0">
                              <Button size="icon" variant="ghost" onClick={() => { setExpForm(exp); setShowExpModal(true); }}>
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => deleteExperience(exp.id)}>
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>

                {/* ── Education ── */}
                <TabsContent value="education" className="space-y-4">
                  {isEditing && (
                    <Button size="sm" variant="outline" onClick={() => { setEduForm({}); setShowEduModal(true); }}>
                      <Plus className="w-4 h-4 mr-1" /> Add Education
                    </Button>
                  )}
                  {education.length === 0 ? (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <GraduationCap className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">No education added yet</p>
                        {isEditing && (
                          <Button size="sm" variant="outline" className="mt-4" onClick={() => { setEduForm({}); setShowEduModal(true); }}>
                            <Plus className="w-4 h-4 mr-1" /> Add Education
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ) : education.map(edu => (
                    <Card key={edu.id}>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold">{edu.degree_name || edu.degree_type_display || 'Degree'}</h3>
                            <div className="text-accent font-medium">{edu.institution_name}</div>
                            <div className="text-sm text-muted-foreground">
                              {edu.field_of_study && `${edu.field_of_study} · `}
                              {edu.start_date && new Date(edu.start_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}
                              {' – '}
                              {edu.is_current
                                ? <span className="text-green-500 font-medium">Present</span>
                                : edu.end_date && new Date(edu.end_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {edu.degree_type_display && (
                                <Badge variant="outline" className="text-xs">{edu.degree_type_display}</Badge>
                              )}
                              {edu.gpa && <span className="text-xs text-muted-foreground">GPA: {edu.gpa}</span>}
                              {edu.location && <span className="text-xs text-muted-foreground">{edu.location}</span>}
                              {edu.is_verified && (
                                <Badge className="text-xs bg-green-500/10 text-green-600 border-green-200">
                                  <CheckCircle2 className="w-3 h-3 mr-1" />Verified
                                </Badge>
                              )}
                            </div>
                          </div>
                          {isEditing && (
                            <div className="flex gap-1 shrink-0">
                              <Button size="icon" variant="ghost" onClick={() => { setEduForm(edu); setShowEduModal(true); }}>
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => deleteEducation(edu.id)}>
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>

                {/* ── Skills ── */}
                <TabsContent value="skills" className="space-y-4">
                  <Card>
                    <CardHeader><CardTitle>Skills</CardTitle></CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {profile.skills.length === 0 && (
                          <p className="text-sm text-muted-foreground">No skills added yet</p>
                        )}
                        {profile.skills.map((skill, idx) => {
                          const name = typeof skill === 'object'
                            ? (skill as Record<string, unknown>).skill_name as string
                            : skill as string;
                          const level = typeof skill === 'object'
                            ? (skill as Record<string, unknown>).proficiency_level_display as string | null
                            : null;
                          return (
                            <Badge key={`skill-${idx}`} variant="secondary" className="px-3 py-1 gap-1">
                              {name}
                              {level && <span className="text-muted-foreground text-xs">· {level}</span>}
                              {isEditing && (
                                <button type="button" onClick={() => removeSkill(name)} className="ml-1 text-muted-foreground hover:text-destructive">
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </Badge>
                          );
                        })}
                      </div>
                      {isEditing && (
                        <div className="flex gap-2">
                          <Input
                            value={newSkill}
                            onChange={e => setNewSkill(e.target.value)}
                            placeholder="Type a skill and press Enter or Add…"
                            onKeyDown={e => e.key === 'Enter' && addSkill()}
                          />
                          <Button type="button" variant="outline" onClick={addSkill}>
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader><CardTitle>Interests</CardTitle></CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {profile.interests.length === 0 && (
                          <p className="text-sm text-muted-foreground">No interests added yet</p>
                        )}
                        {profile.interests.map(i => (
                          <Badge key={i} variant="outline" className="px-3 py-1">
                            {i}
                            {isEditing && (
                              <button type="button" onClick={() => removeInterest(i)} className="ml-1 text-muted-foreground hover:text-destructive">
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </Badge>
                        ))}
                      </div>
                      {isEditing && (
                        <div className="flex gap-2">
                          <Input
                            value={newInterest}
                            onChange={e => setNewInterest(e.target.value)}
                            placeholder="Add an interest…"
                            onKeyDown={e => e.key === 'Enter' && addInterest()}
                          />
                          <Button type="button" variant="outline" onClick={addInterest}>
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ── Certifications ── */}
                <TabsContent value="certifications">
                  <Card>
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <CardTitle>Certifications</CardTitle>
                        {isEditing && (
                          <Button size="sm" variant="outline" onClick={() => setProfile(p => ({
                            ...p,
                            certifications: [...(p.certifications ?? []), {
                              id: `new-cert-${Date.now()}`,
                              name: '', issuing_organization: '', credential_id: '',
                              credential_url: '', issue_date: '', expiry_date: '', does_not_expire: false,
                            }],
                          }))}>
                            <Plus className="w-4 h-4 mr-1" /> Add
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {(profile.certifications ?? []).length === 0 && (
                        <p className="text-muted-foreground text-sm">No certifications added yet</p>
                      )}
                      {(profile.certifications ?? []).map((cert, idx) => (
                        <div key={cert.id || idx} className="p-3 border rounded-lg space-y-2">
                          {isEditing ? (
                            <>
                              <Input
                                value={cert.name || ''}
                                placeholder="Certification Name *"
                                onChange={e => {
                                  const u = [...profile.certifications];
                                  u[idx] = { ...u[idx], name: e.target.value };
                                  setProfile(p => ({ ...p, certifications: u }));
                                }}
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <Input value={cert.issuing_organization || ''} placeholder="Issuing Organization"
                                  onChange={e => { const u = [...profile.certifications]; u[idx] = { ...u[idx], issuing_organization: e.target.value }; setProfile(p => ({ ...p, certifications: u })); }} />
                                <Input value={cert.credential_id || ''} placeholder="Credential ID"
                                  onChange={e => { const u = [...profile.certifications]; u[idx] = { ...u[idx], credential_id: e.target.value }; setProfile(p => ({ ...p, certifications: u })); }} />
                                <Input value={cert.credential_url || ''} placeholder="Credential URL"
                                  onChange={e => { const u = [...profile.certifications]; u[idx] = { ...u[idx], credential_url: e.target.value }; setProfile(p => ({ ...p, certifications: u })); }} />
                                <Input type="date" value={cert.issue_date || ''}
                                  onChange={e => { const u = [...profile.certifications]; u[idx] = { ...u[idx], issue_date: e.target.value }; setProfile(p => ({ ...p, certifications: u })); }} />
                                <Input type="date" value={cert.expiry_date || ''} placeholder="Expiry Date"
                                  disabled={cert.does_not_expire}
                                  onChange={e => { const u = [...profile.certifications]; u[idx] = { ...u[idx], expiry_date: e.target.value }; setProfile(p => ({ ...p, certifications: u })); }} />
                              </div>
                              <div className="flex items-center gap-2">
                                <input type="checkbox" id={`noexp-${idx}`} checked={cert.does_not_expire ?? false}
                                  onChange={e => {
                                    const u = [...profile.certifications];
                                    u[idx] = { ...u[idx], does_not_expire: e.target.checked, expiry_date: e.target.checked ? '' : u[idx].expiry_date };
                                    setProfile(p => ({ ...p, certifications: u }));
                                  }} />
                                <Label htmlFor={`noexp-${idx}`} className="text-sm">Does not expire</Label>
                              </div>
                              <Button size="sm" variant="ghost" className="text-destructive" type="button" onClick={() => {
                                const c = profile.certifications[idx];
                                if (c.id && !String(c.id).startsWith('new-')) profileService.certifications.delete(String(c.id));
                                setProfile(p => ({ ...p, certifications: p.certifications.filter((_, i) => i !== idx) }));
                              }}>Remove</Button>
                            </>
                          ) : (
                            <div>
                              <div className="font-semibold flex items-center gap-2">
                                {cert.name}
                                {!cert.does_not_expire && cert.expiry_date && new Date(cert.expiry_date) < new Date() && (
                                  <Badge variant="destructive" className="text-xs">Expired</Badge>
                                )}
                              </div>
                              {cert.issuing_organization && (
                                <div className="text-sm text-muted-foreground">{cert.issuing_organization}</div>
                              )}
                              <div className="text-xs text-muted-foreground flex flex-wrap gap-3 mt-1">
                                {cert.credential_id && <span>ID: {cert.credential_id}</span>}
                                {cert.issue_date && <span>Issued: {cert.issue_date}</span>}
                                {cert.does_not_expire
                                  ? <span>No expiry</span>
                                  : cert.expiry_date && <span>Expires: {cert.expiry_date}</span>}
                              </div>
                              {cert.credential_url && (
                                <a href={cert.credential_url} target="_blank" rel="noopener noreferrer"
                                  className="text-xs text-blue-500 hover:underline">View credential ↗</a>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ── Languages ── */}
                <TabsContent value="languages">
                  <Card>
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <CardTitle>Languages</CardTitle>
                        {isEditing && (
                          <Button size="sm" variant="outline" onClick={() => setProfile(p => ({
                            ...p,
                            languages: [...(p.languages ?? []), { id: `new-lang-${Date.now()}`, language_name: '', language_code: '', proficiency: '' }],
                          }))}><Plus className="w-4 h-4 mr-1" /> Add</Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(profile.languages ?? []).length === 0 && (
                        <p className="text-muted-foreground text-sm">No languages added yet</p>
                      )}
                      {(profile.languages ?? []).map((lang, idx) => (
                        <div key={lang.id || idx} className="flex items-center gap-3 p-2 border rounded-lg">
                          {isEditing ? (
                            <>
                              <Input
                                value={lang.language_name || ''}
                                placeholder="Language *"
                                className="flex-1"
                                onChange={e => {
                                  const u = [...profile.languages];
                                  u[idx] = { ...u[idx], language_name: e.target.value, language_code: e.target.value.toLowerCase().replace(/\s+/g, '_').slice(0, 10) };
                                  setProfile(p => ({ ...p, languages: u }));
                                }}
                              />
                              <Input
                                value={lang.proficiency || ''}
                                placeholder="Proficiency"
                                className="flex-1"
                                onChange={e => {
                                  const u = [...profile.languages];
                                  u[idx] = { ...u[idx], proficiency: e.target.value };
                                  setProfile(p => ({ ...p, languages: u }));
                                }}
                              />
                              <div className="flex items-center gap-1">
                                <input type="checkbox" id={`native-${idx}`} checked={lang.is_native ?? false}
                                  onChange={e => {
                                    const u = [...profile.languages];
                                    u[idx] = { ...u[idx], is_native: e.target.checked };
                                    setProfile(p => ({ ...p, languages: u }));
                                  }} />
                                <Label htmlFor={`native-${idx}`} className="text-xs whitespace-nowrap">Native</Label>
                              </div>
                              <Button type="button" size="icon" variant="ghost" onClick={() => {
                                if (!String(lang.id).startsWith('new-')) profileService.languages.delete(lang.id);
                                setProfile(p => ({ ...p, languages: p.languages.filter((_, i) => i !== idx) }));
                              }}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                            </>
                          ) : (
                            <>
                              <span className="font-medium">{lang.language_name}</span>
                              {lang.is_native && <Badge className="text-xs">Native</Badge>}
                              {lang.proficiency && <span className="text-sm text-muted-foreground">{lang.proficiency}</span>}
                            </>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ── Projects ── */}
                <TabsContent value="projects">
                  <Card>
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <CardTitle>Projects</CardTitle>
                        {isEditing && (
                          <Button size="sm" variant="outline" onClick={() => setProfile(p => ({
                            ...p,
                            projects: [...(p.projects ?? []), { id: `new-proj-${Date.now()}`, title: '', description: '', project_url: '', technologies: [] }],
                          }))}><Plus className="w-4 h-4 mr-1" /> Add</Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {(profile.projects ?? []).length === 0 && (
                        <p className="text-muted-foreground text-sm">No projects added yet</p>
                      )}
                      {(profile.projects ?? []).map((proj, idx) => (
                        <div key={proj.id || idx} className="p-3 border rounded-lg space-y-2">
                          {isEditing ? (
                            <>
                              <Input value={proj.title || ''} placeholder="Project Name *"
                                onChange={e => { const u = [...profile.projects]; u[idx] = { ...u[idx], title: e.target.value }; setProfile(p => ({ ...p, projects: u })); }} />
                              <Textarea value={proj.description || ''} placeholder="Description" rows={2}
                                onChange={e => { const u = [...profile.projects]; u[idx] = { ...u[idx], description: e.target.value }; setProfile(p => ({ ...p, projects: u })); }} />
                              <div className="grid grid-cols-2 gap-2">
                                <Input value={proj.project_url || ''} placeholder="Project URL"
                                  onChange={e => { const u = [...profile.projects]; u[idx] = { ...u[idx], project_url: e.target.value }; setProfile(p => ({ ...p, projects: u })); }} />
                                <Input
                                  value={Array.isArray(proj.technologies) ? proj.technologies.join(', ') : (proj.technologies || '')}
                                  placeholder="Technologies (comma-separated)"
                                  onChange={e => {
                                    const u = [...profile.projects];
                                    u[idx] = { ...u[idx], technologies: e.target.value.split(',').map(t => t.trim()).filter(Boolean) };
                                    setProfile(p => ({ ...p, projects: u }));
                                  }}
                                />
                                <Input type="date" value={proj.start_date || ''}
                                  onChange={e => { const u = [...profile.projects]; u[idx] = { ...u[idx], start_date: e.target.value }; setProfile(p => ({ ...p, projects: u })); }} />
                                <Input type="date" value={proj.end_date || ''}
                                  onChange={e => { const u = [...profile.projects]; u[idx] = { ...u[idx], end_date: e.target.value }; setProfile(p => ({ ...p, projects: u })); }} />
                              </div>
                              <Button size="sm" variant="ghost" className="text-destructive" type="button" onClick={() => {
                                if (!String(proj.id).startsWith('new-')) profileService.projects.delete(proj.id);
                                setProfile(p => ({ ...p, projects: p.projects.filter((_, i) => i !== idx) }));
                              }}>Remove</Button>
                            </>
                          ) : (
                            <div>
                              <div className="font-semibold">{proj.title}</div>
                              {proj.description && <p className="text-sm text-muted-foreground">{proj.description}</p>}
                              {proj.technologies && proj.technologies.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {proj.technologies.map(t => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
                                </div>
                              )}
                              <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                                {proj.start_date && <span>From: {proj.start_date}</span>}
                                {proj.end_date && <span>To: {proj.end_date}</span>}
                              </div>
                              {proj.project_url && (
                                <a href={proj.project_url} target="_blank" rel="noopener noreferrer"
                                  className="text-xs text-blue-500 hover:underline">View project ↗</a>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* ── Social Links ── */}
                <TabsContent value="social">
                  <Card>
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <CardTitle>Social & Professional Links</CardTitle>
                        {isEditing && (
                          <Button size="sm" variant="outline" onClick={() => setProfile(p => ({
                            ...p,
                            social_links: [...(p.social_links ?? []), { id: `new-link-${Date.now()}`, platform: '', url: '' }],
                          }))}><Plus className="w-4 h-4 mr-1" /> Add</Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {(profile.social_links ?? []).length === 0 && (
                        <p className="text-muted-foreground text-sm">No links added yet</p>
                      )}
                      {(profile.social_links ?? []).map((link, idx) => (
                        <div key={link.id || idx} className="flex items-center gap-3 p-2 border rounded-lg">
                          {isEditing ? (
                            <>
                              <Input value={link.platform || ''} placeholder="Platform (e.g., LinkedIn)" className="flex-1"
                                onChange={e => { const u = [...profile.social_links]; u[idx] = { ...u[idx], platform: e.target.value }; setProfile(p => ({ ...p, social_links: u })); }} />
                              <Input value={link.url || ''} placeholder="https://…" className="flex-1"
                                onChange={e => { const u = [...profile.social_links]; u[idx] = { ...u[idx], url: e.target.value }; setProfile(p => ({ ...p, social_links: u })); }} />
                              <Button type="button" size="icon" variant="ghost" onClick={() => {
                                if (!String(link.id).startsWith('new-')) profileService.socialLinks.delete(link.id);
                                setProfile(p => ({ ...p, social_links: p.social_links.filter((_, i) => i !== idx) }));
                              }}><Trash2 className="w-4 h-4 text-destructive" /></Button>
                            </>
                          ) : (
                            <>
                              <span className="font-medium w-28 shrink-0">{link.platform}</span>
                              <a
                                href={link.url.startsWith('http') ? link.url : `https://${link.url}`}
                                target="_blank" rel="noopener noreferrer"
                                className="text-sm text-blue-500 hover:underline truncate">{link.url}</a>
                            </>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>

              </Tabs>
            </div>
          </div>
        </div>
      </DashboardLayout>

      {/* ── Education Modal ── */}
      {showEduModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => { setShowEduModal(false); setEduForm({}); }}
        >
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <CardHeader>
              <CardTitle>{eduForm.id ? 'Edit Education' : 'Add Education'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label>Institution Name *</Label>
                  <Input value={eduForm.institution_name || ''} placeholder="e.g., MIT, Stanford University"
                    onChange={e => setEduForm(f => ({ ...f, institution_name: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Degree Type</Label>
                  <Select
                    value={eduForm.degree_type || 'bachelor'}
                    onValueChange={v => setEduForm(f => ({ ...f, degree_type: v }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DEGREE_TYPES.map(d => (
                        <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Degree Name</Label>
                  <Input value={eduForm.degree_name || ''} placeholder="e.g., Bachelor of Science"
                    onChange={e => setEduForm(f => ({ ...f, degree_name: e.target.value }))} />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Field of Study</Label>
                  <Input value={eduForm.field_of_study || ''} placeholder="e.g., Computer Science"
                    onChange={e => setEduForm(f => ({ ...f, field_of_study: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Start Date *</Label>
                  <Input type="date" value={eduForm.start_date || ''}
                    onChange={e => setEduForm(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Input type="date" value={eduForm.end_date || ''} disabled={!!eduForm.is_current}
                    onChange={e => setEduForm(f => ({ ...f, end_date: e.target.value }))} />
                </div>
                <div className="col-span-2 flex items-center gap-2">
                  <input
                    type="checkbox" id="is_current_edu"
                    checked={!!eduForm.is_current}
                    onChange={e => setEduForm(f => ({ ...f, is_current: e.target.checked, end_date: e.target.checked ? '' : f.end_date }))}
                  />
                  <Label htmlFor="is_current_edu">Currently studying here</Label>
                </div>
                <div className="space-y-2">
                  <Label>GPA</Label>
                  <Input type="number" step="0.01" min="0" max="10" placeholder="e.g., 3.8"
                    value={eduForm.gpa || ''}
                    onChange={e => setEduForm(f => ({ ...f, gpa: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input value={eduForm.location || ''} placeholder="City, Country"
                    onChange={e => setEduForm(f => ({ ...f, location: e.target.value }))} />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Description</Label>
                  <Textarea value={eduForm.description || ''} rows={3}
                    placeholder="Key courses, achievements, activities…"
                    onChange={e => setEduForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => { setShowEduModal(false); setEduForm({}); }}>Cancel</Button>
                <Button onClick={handleEduSave} disabled={isEduSaving}>
                  {isEduSaving && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Save
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Experience Modal ── */}
      {showExpModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => { setShowExpModal(false); setExpForm({}); }}
        >
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <CardHeader>
              <CardTitle>{expForm.id ? 'Edit Experience' : 'Add Experience'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Job Title *</Label>
                  <Input value={expForm.job_title || ''} placeholder="e.g., Software Engineer"
                    onChange={e => setExpForm(f => ({ ...f, job_title: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Company *</Label>
                  <Input value={expForm.company_name || ''} placeholder="e.g., Google"
                    onChange={e => setExpForm(f => ({ ...f, company_name: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Employment Type</Label>
                  <Select
                    value={expForm.employment_type || 'full_time'}
                    onValueChange={v => setExpForm(f => ({ ...f, employment_type: v }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EMPLOYMENT_TYPES.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Work Location</Label>
                  <Select
                    value={expForm.work_location_type || 'onsite'}
                    onValueChange={v => setExpForm(f => ({ ...f, work_location_type: v }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {WORK_LOCATION_TYPES.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Location</Label>
                  <Input value={expForm.location || ''} placeholder="City, Country"
                    onChange={e => setExpForm(f => ({ ...f, location: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Start Date *</Label>
                  <Input type="date" value={expForm.start_date || ''}
                    onChange={e => setExpForm(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Input type="date" value={expForm.end_date || ''} disabled={!!expForm.is_current}
                    onChange={e => setExpForm(f => ({ ...f, end_date: e.target.value }))} />
                </div>
                <div className="col-span-2 flex items-center gap-2">
                  <input
                    type="checkbox" id="is_current_exp"
                    checked={!!expForm.is_current}
                    onChange={e => setExpForm(f => ({ ...f, is_current: e.target.checked, end_date: e.target.checked ? '' : f.end_date }))}
                  />
                  <Label htmlFor="is_current_exp">I currently work here</Label>
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Description</Label>
                  <Textarea value={expForm.description || ''} rows={4}
                    placeholder="Describe your role, responsibilities, and key achievements…"
                    onChange={e => setExpForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => { setShowExpModal(false); setExpForm({}); }}>Cancel</Button>
                <Button onClick={handleExpSave} disabled={isExpSaving}>
                  {isExpSaving && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Save
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
};

export default Profile;
