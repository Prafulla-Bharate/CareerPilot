import React, { useState } from 'react';
import { profileService } from '@/services/profile.service';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import {
  User,
  GraduationCap,
  Briefcase,
  Target,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  X,
  Rocket,
  Loader2,
} from 'lucide-react';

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

const EXPERIENCE_LEVELS = [
  { value: 'student', label: 'Student' },
  { value: 'entry', label: 'Entry Level (0–2 yrs)' },
  { value: 'mid', label: 'Mid Level (2–5 yrs)' },
  { value: 'senior', label: 'Senior Level (5–10 yrs)' },
  { value: 'lead', label: 'Lead / Manager (10+ yrs)' },
  { value: 'executive', label: 'Executive' },
];

const steps = [
  { id: 1, title: 'Personal Info', icon: User },
  { id: 2, title: 'Education', icon: GraduationCap },
  { id: 3, title: 'Experience', icon: Briefcase },
  { id: 4, title: 'Skills & Goals', icon: Target },
];

const ProfileCreate = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [creationMode, setCreationMode] = useState<'none' | 'manual' | 'resume'>('none');
  const [currentStep, setCurrentStep] = useState(1);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isParsingResume, setIsParsingResume] = useState(false);

  const [formData, setFormData] = useState({
    phone: '',
    date_of_birth: '',
    address: '',
    city: '',
    state: '',
    country: '',
    bio: '',
    education: [{ degree: '', institution: '', field: '', startYear: '', endYear: '', grade: '', degree_type: 'bachelor' }],
    experience: [
      { company: '', position: '', location: '', startDate: '', endDate: '', isCurrent: false, description: '' },
    ],
    skills: [] as string[],
    interests: [] as string[],
    careerGoals: '',
    experienceLevel: '',
    certifications: [{ name: '', authority: '', license_number: '', url: '', date_obtained: '', valid_until: '' }],
    languages: [{ name: '', proficiency: '' }],
    projects: [{ name: '', description: '', url: '', technologies: '', start_date: '', end_date: '' }],
    social_links: [{ platform: '', url: '' }],
  });

  const [newSkill, setNewSkill] = useState('');
  const [newInterest, setNewInterest] = useState('');

  const progress = (currentStep / steps.length) * 100;

  /* -------------------- Helpers -------------------- */

  const removeInterest = (interest: string) =>
    setFormData({ ...formData, interests: formData.interests.filter((i) => i !== interest) });

  const addEducation = () =>
    setFormData({
      ...formData,
      education: [...formData.education, { degree: '', institution: '', field: '', startYear: '', endYear: '', grade: '', degree_type: 'bachelor' }],
    });

  const removeEducation = (index: number) =>
    setFormData({ ...formData, education: formData.education.filter((_, i) => i !== index) });

  const addExperience = () =>
    setFormData({
      ...formData,
      experience: [
        ...formData.experience,
        { company: '', position: '', location: '', startDate: '', endDate: '', isCurrent: false, description: '' },
      ],
    });

  const removeExperience = (index: number) =>
    setFormData({ ...formData, experience: formData.experience.filter((_, i) => i !== index) });

  const addSkill = () => {
    if (!newSkill.trim()) return;
    setFormData({ ...formData, skills: [...formData.skills, newSkill.trim()] });
    setNewSkill('');
  };

  const removeSkill = (skill: string) =>
    setFormData({ ...formData, skills: formData.skills.filter((s) => s !== skill) });

  const addInterest = () => {
    if (!newInterest.trim()) return;
    setFormData({ ...formData, interests: [...formData.interests, newInterest.trim()] });
    setNewInterest('');
  };

  const normalizeDateForApi = (value?: string | null): string | null => {
    if (!value) return null;
    const cleaned = String(value).trim();
    if (!cleaned) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return cleaned;
    if (/^\d{4}-\d{2}$/.test(cleaned)) return `${cleaned}-01`;
    if (/^\d{4}$/.test(cleaned)) return `${cleaned}-01-01`;
    return null;
  };

  const handleResumeParse = async () => {
    if (!resumeFile) {
      toast({
        variant: 'destructive',
        title: 'Please upload a resume',
        description: 'Select a PDF, DOCX, or TXT file to continue.',
      });
      return;
    }

    setIsParsingResume(true);
    try {
      const response = await profileService.parseResumeForOnboarding(resumeFile);
      const parsed = response?.parsed_data || {};

      const locationText = typeof parsed.location === 'string' ? parsed.location : '';

      const parsedEducation = Array.isArray(parsed.education) && parsed.education.length > 0
        ? parsed.education.map((edu: any) => ({
            degree: edu?.degree || '',
            institution: edu?.institution || '',
            field: edu?.field || '',
            startYear: edu?.startYear || '',
            endYear: edu?.endYear || '',
            grade: edu?.grade || '',
            degree_type: 'bachelor',
          }))
        : formData.education;

      const parsedExperience = Array.isArray(parsed.experience) && parsed.experience.length > 0
        ? parsed.experience.map((exp: any) => ({
            company: exp?.company || '',
            position: exp?.position || '',
            location: exp?.location || '',
            startDate: normalizeDateForApi(exp?.startDate) || '',
            endDate: normalizeDateForApi(exp?.endDate) || '',
            isCurrent: Boolean(exp?.isCurrent),
            description: exp?.description || '',
          }))
        : formData.experience;

      const socialLinks = [...formData.social_links];
      if (parsed.linkedin_url) socialLinks.push({ platform: 'LinkedIn', url: parsed.linkedin_url });
      if (parsed.github_url) socialLinks.push({ platform: 'GitHub', url: parsed.github_url });
      if (parsed.portfolio_url) socialLinks.push({ platform: 'Portfolio', url: parsed.portfolio_url });

      const dedupedSocialLinks = socialLinks.filter(
        (link, index, array) => link.url && array.findIndex((item) => item.url === link.url) === index
      );

      setFormData((prev) => ({
        ...prev,
        phone: parsed.phone || prev.phone,
        city: locationText || prev.city,
        bio: parsed.bio || prev.bio,
        education: parsedEducation,
        experience: parsedExperience,
        skills: Array.isArray(parsed.skills) && parsed.skills.length > 0 ? parsed.skills : prev.skills,
        interests: Array.isArray(parsed.interests) && parsed.interests.length > 0 ? parsed.interests : prev.interests,
        careerGoals: parsed.career_goal || prev.careerGoals,
        experienceLevel: parsed.experience_level || prev.experienceLevel,
        social_links: dedupedSocialLinks.length > 0 ? dedupedSocialLinks : prev.social_links,
      }));

      setCreationMode('manual');
      setCurrentStep(1);
      toast({
        title: 'Resume parsed successfully',
        description: 'Your profile has been auto-filled. Review and edit before saving.',
      });
    } catch (error) {
      console.error('Resume parse failed:', error);
      toast({
        variant: 'destructive',
        title: 'Could not parse resume',
        description: 'Please try another file or continue with manual setup.',
      });
    } finally {
      setIsParsingResume(false);
    }
  };

  const handleSubmit = async () => {
    // Build the main profile payload with fields the backend actually supports
    const locationParts = [formData.city, formData.state, formData.country].filter(Boolean);
    const mainProfile = {
      phone: formData.phone,
      location: locationParts.join(', '),
      bio: formData.bio,
      skills: formData.skills,
      interests: formData.interests,
      experience_level: formData.experienceLevel || '',
    };
    try {
      await profileService.updateProfile(mainProfile);
      // Save education
      await Promise.all(
        formData.education.filter(edu => edu.institution || edu.degree).map(edu => {
          const payload = {
            institution_name: edu.institution,
            degree_type: edu.degree_type || 'bachelor',
            degree_name: edu.degree,
            field_of_study: edu.field,
            start_date: edu.startYear ? `${edu.startYear}-01-01` : null,
            end_date: (edu.endYear && edu.endYear !== edu.startYear) ? `${edu.endYear}-01-01` : null,
            is_current: !edu.endYear,
            gpa: edu.grade && !isNaN(Number(edu.grade)) ? Number(edu.grade) : null,
          };
          return profileService.education.create(payload);
        })
      );
      // Save experience
      await Promise.all(
        formData.experience.filter(exp => exp.company && exp.position).map(exp => profileService.experience.create({
          company_name: exp.company,
          job_title: exp.position,
          location: exp.location || '',
          start_date: normalizeDateForApi(exp.startDate),
          end_date: exp.isCurrent ? null : normalizeDateForApi(exp.endDate),
          is_current: exp.isCurrent || false,
          description: exp.description || '',
          employment_type: 'full_time',
        }))
      );
      // Save certifications
      await Promise.all(
        formData.certifications.filter(c => c.name).map(cert => profileService.certifications.create({
          name: cert.name,
          issuing_organization: cert.authority || '',
          credential_id: cert.license_number || '',
          credential_url: cert.url || '',
          issue_date: cert.date_obtained || null,
          expiry_date: cert.valid_until || null,
        }))
      );
      // Save languages
      await Promise.all(
        formData.languages.filter(l => l.name).map(lang => profileService.languages.create({
          language_name: lang.name,
          language_code: lang.name.toLowerCase().replace(/\s+/g, '_').slice(0, 10),
          proficiency: lang.proficiency || '',
        }))
      );
      // Save projects
      await Promise.all(
        formData.projects.filter(p => p.name).map(proj => profileService.projects.create({
          title: proj.name,
          description: proj.description || '',
          project_url: proj.url || '',
          start_date: proj.start_date || null,
          end_date: proj.end_date || null,
          technologies: proj.technologies ? proj.technologies.split(',').map(t => t.trim()) : [],
        }))
      );
      // Save social links
      await Promise.all(
        formData.social_links.filter(l => l.platform && l.url).map(link => profileService.socialLinks.create(link))
      );
      toast({ title: 'Profile created!', description: 'Your profile has been saved successfully.' });
      navigate('/profile');
    } catch (err) {
      console.error('Profile create error:', err);
      toast({ variant: 'destructive', title: 'Failed to save profile', description: 'Please try again.' });
    }
  };

  /* -------------------- UI -------------------- */

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Complete Your Profile</h1>
          <p className="text-muted-foreground">Help us personalize your career guidance experience</p>
        </div>

        {creationMode === 'none' && (
          <div className="space-y-4 my-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="border-2 hover:border-primary/60 transition-all cursor-pointer" onClick={() => setCreationMode('manual')}>
                <CardContent className="p-6 text-center space-y-3">
                  <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle>Create Manually</CardTitle>
                  <p className="text-sm text-muted-foreground">Fill your profile step by step with full control.</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-primary/30 hover:border-primary transition-all cursor-pointer" onClick={() => setCreationMode('resume')}>
                <CardContent className="p-6 text-center space-y-3">
                  <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Rocket className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle>Upload Resume</CardTitle>
                  <p className="text-sm text-muted-foreground">Auto-fill your profile in minutes using AI parsing.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {creationMode === 'resume' && (
          <Card className="max-w-2xl mx-auto">
            <CardContent className="p-6 space-y-4">
              <CardTitle>Upload Resume</CardTitle>
              <p className="text-sm text-muted-foreground">Supported formats: PDF, DOCX, TXT, DOC, RTF</p>

              <Input
                type="file"
                accept=".pdf,.docx,.txt,.md,.doc,.rtf"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              />

              <div className="flex gap-3">
                <Button onClick={handleResumeParse} disabled={!resumeFile || isParsingResume} className="flex-1">
                  {isParsingResume ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Parsing...
                    </>
                  ) : (
                    <>
                      <Rocket className="w-4 h-4 mr-2" /> Parse Resume & Continue
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={() => setCreationMode('none')}>
                  Back
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {creationMode === 'manual' && (
          <>
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => setCreationMode('none')}>
                Change Method
              </Button>
            </div>
            <Progress value={progress} className="h-2" />

            <Card>
              <CardContent className="p-6">
                {currentStep === 1 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    <CardTitle>Personal Information</CardTitle>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Phone Number</Label>
                        <Input placeholder="+1 (555) 000-0000" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Date of Birth</Label>
                        <Input type="date" value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <Label>Address</Label>
                        <Input placeholder="Street address" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <Label>City</Label>
                        <Input placeholder="City" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <Label>State/Province</Label>
                        <Input placeholder="State" value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Country</Label>
                        <Input placeholder="Country" value={formData.country} onChange={(e) => setFormData({ ...formData, country: e.target.value })} />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <Label>Bio</Label>
                        <Textarea placeholder="Tell us about yourself..." value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} rows={3} />
                      </div>
                    </div>
                  </motion.div>
                )}
                {currentStep === 2 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    <CardTitle>Education</CardTitle>
                    <Button variant="outline" size="sm" onClick={addEducation} className="mb-4">
                      <Plus className="w-4 h-4 mr-1" /> Add More
                    </Button>
                    {formData.education.map((edu, index) => (
                      <div key={index} className="p-4 border rounded-lg space-y-4 mb-4">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">Education {index + 1}</span>
                          {formData.education.length > 1 && (
                            <Button variant="ghost" size="icon" onClick={() => removeEducation(index)}>
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Degree Type</Label>
                            <Select
                              value={edu.degree_type || 'bachelor'}
                              onValueChange={v => {
                                const updated = [...formData.education];
                                updated[index].degree_type = v;
                                setFormData({ ...formData, education: updated });
                              }}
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
                            <Input placeholder="e.g., Bachelor of Science" value={edu.degree} onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].degree = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>Institution</Label>
                            <Input placeholder="University name" value={edu.institution} onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].institution = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>Field of Study</Label>
                            <Input placeholder="Major/Specialization" value={edu.field} onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].field = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>Grade/GPA</Label>
                            <Input placeholder="e.g., 3.8" value={edu.grade} onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].grade = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>Start Year</Label>
                            <Input type="number" placeholder="2020" value={edu.startYear} onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].startYear = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>End Year</Label>
                            <Input type="number" placeholder="2024" value={edu.endYear} onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].endYear = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
                {currentStep === 3 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    <CardTitle>Work Experience</CardTitle>
                    <Button variant="outline" size="sm" onClick={addExperience} className="mb-4">
                      <Plus className="w-4 h-4 mr-1" /> Add More
                    </Button>
                    {formData.experience.map((exp, index) => (
                      <div key={index} className="p-4 border rounded-lg space-y-4 mb-4">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">Experience {index + 1}</span>
                          {formData.experience.length > 1 && (
                            <Button variant="ghost" size="icon" onClick={() => removeExperience(index)}>
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Job Title</Label>
                            <Input placeholder="e.g., Software Engineer" value={exp.position} onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].position = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>Company</Label>
                            <Input placeholder="Company name" value={exp.company} onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].company = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>Location</Label>
                            <Input placeholder="City, Country" value={exp.location} onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].location = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>Start Date</Label>
                            <Input type="date" value={exp.startDate} onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].startDate = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }} />
                          </div>
                          <div className="space-y-2">
                            <Label>End Date</Label>
                            <Input type="date" value={exp.endDate} disabled={exp.isCurrent} onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].endDate = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }} />
                          </div>
                          <div className="col-span-2 flex items-center gap-2">
                            <input
                              type="checkbox"
                              id={`isCurrent-${index}`}
                              checked={exp.isCurrent}
                              onChange={(e) => {
                                const updated = [...formData.experience];
                                updated[index].isCurrent = e.target.checked;
                                if (e.target.checked) updated[index].endDate = '';
                                setFormData({ ...formData, experience: updated });
                              }}
                            />
                            <Label htmlFor={`isCurrent-${index}`}>I currently work here</Label>
                          </div>
                          <div className="space-y-2 md:col-span-2">
                            <Label>Description</Label>
                            <Textarea placeholder="Describe your responsibilities..." value={exp.description} onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].description = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }} rows={3} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
                {currentStep === 4 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    <CardTitle>Skills & Career Goals</CardTitle>
                    <div>
                      <Label>Skills</Label>
                      <div className="flex gap-2">
                        <Input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} />
                        <Button onClick={addSkill}>Add</Button>
                      </div>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {formData.skills.map((s) => (
                          <Badge key={s}>
                            {s}
                            <button className="ml-2" onClick={() => removeSkill(s)}>
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label>Interests</Label>
                      <div className="flex gap-2">
                        <Input value={newInterest} onChange={(e) => setNewInterest(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && addInterest()}
                          placeholder="Add an interest…" />
                        <Button type="button" onClick={addInterest}>Add</Button>
                      </div>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {formData.interests.map((i) => (
                          <Badge key={i} variant="outline">
                            {i}
                            <button type="button" className="ml-2" onClick={() => removeInterest(i)}>
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label>Career Goals</Label>
                      <Textarea
                        rows={4}
                        value={formData.careerGoals}
                        onChange={(e) => setFormData({ ...formData, careerGoals: e.target.value })}
                        placeholder="Describe your short and long-term career goals…"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Experience Level</Label>
                      <Select
                        value={formData.experienceLevel}
                        onValueChange={v => setFormData({ ...formData, experienceLevel: v })}
                      >
                        <SelectTrigger><SelectValue placeholder="Select your experience level" /></SelectTrigger>
                        <SelectContent>
                          {EXPERIENCE_LEVELS.map(l => (
                            <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {/* Certifications Section */}
                    <div>
                      <CardTitle>Certifications</CardTitle>
                      {formData.certifications.map((cert, idx) => (
                        <div key={idx} className="p-2 border rounded mb-2 flex flex-col gap-2">
                          <Input placeholder="Certification Name" value={cert.name} onChange={e => {
                            const updated = [...formData.certifications];
                            updated[idx].name = e.target.value;
                            setFormData({ ...formData, certifications: updated });
                          }} />
                          <Input placeholder="Authority" value={cert.authority} onChange={e => {
                            const updated = [...formData.certifications];
                            updated[idx].authority = e.target.value;
                            setFormData({ ...formData, certifications: updated });
                          }} />
                          <Input placeholder="License Number" value={cert.license_number} onChange={e => {
                            const updated = [...formData.certifications];
                            updated[idx].license_number = e.target.value;
                            setFormData({ ...formData, certifications: updated });
                          }} />
                          <Input placeholder="URL" value={cert.url} onChange={e => {
                            const updated = [...formData.certifications];
                            updated[idx].url = e.target.value;
                            setFormData({ ...formData, certifications: updated });
                          }} />
                          <Input type="date" placeholder="Date Obtained" value={cert.date_obtained} onChange={e => {
                            const updated = [...formData.certifications];
                            updated[idx].date_obtained = e.target.value;
                            setFormData({ ...formData, certifications: updated });
                          }} />
                          <Input type="date" placeholder="Valid Until" value={cert.valid_until} onChange={e => {
                            const updated = [...formData.certifications];
                            updated[idx].valid_until = e.target.value;
                            setFormData({ ...formData, certifications: updated });
                          }} />
                          {formData.certifications.length > 1 && (
                            <Button variant="ghost" size="sm" onClick={() => setFormData({ ...formData, certifications: formData.certifications.filter((_, i) => i !== idx) })}>Remove</Button>
                          )}
                        </div>
                      ))}
                      <Button variant="outline" size="sm" onClick={() => setFormData({ ...formData, certifications: [...formData.certifications, { name: '', authority: '', license_number: '', url: '', date_obtained: '', valid_until: '' }] })}>Add Certification</Button>
                    </div>
                    {/* Languages Section */}
                    <div>
                      <CardTitle>Languages</CardTitle>
                      {formData.languages.map((lang, idx) => (
                        <div key={idx} className="p-2 border rounded mb-2 flex flex-col gap-2">
                          <Input placeholder="Language" value={lang.name} onChange={e => {
                            const updated = [...formData.languages];
                            updated[idx].name = e.target.value;
                            setFormData({ ...formData, languages: updated });
                          }} />
                          <Input placeholder="Proficiency (e.g., Native, Fluent, Intermediate)" value={lang.proficiency} onChange={e => {
                            const updated = [...formData.languages];
                            updated[idx].proficiency = e.target.value;
                            setFormData({ ...formData, languages: updated });
                          }} />
                          {formData.languages.length > 1 && (
                            <Button variant="ghost" size="sm" onClick={() => setFormData({ ...formData, languages: formData.languages.filter((_, i) => i !== idx) })}>Remove</Button>
                          )}
                        </div>
                      ))}
                      <Button variant="outline" size="sm" onClick={() => setFormData({ ...formData, languages: [...formData.languages, { name: '', proficiency: '' }] })}>Add Language</Button>
                    </div>
                    {/* Projects Section */}
                    <div>
                      <CardTitle>Projects</CardTitle>
                      {formData.projects.map((proj, idx) => (
                        <div key={idx} className="p-2 border rounded mb-2 flex flex-col gap-2">
                          <Input placeholder="Project Name" value={proj.name} onChange={e => {
                            const updated = [...formData.projects];
                            updated[idx].name = e.target.value;
                            setFormData({ ...formData, projects: updated });
                          }} />
                          <Textarea placeholder="Description" value={proj.description} onChange={e => {
                            const updated = [...formData.projects];
                            updated[idx].description = e.target.value;
                            setFormData({ ...formData, projects: updated });
                          }} />
                          <Input placeholder="URL" value={proj.url} onChange={e => {
                            const updated = [...formData.projects];
                            updated[idx].url = e.target.value;
                            setFormData({ ...formData, projects: updated });
                          }} />
                          <Input placeholder="Technologies (comma separated)" value={proj.technologies} onChange={e => {
                            const updated = [...formData.projects];
                            updated[idx].technologies = e.target.value;
                            setFormData({ ...formData, projects: updated });
                          }} />
                          <Input type="date" placeholder="Start Date" value={proj.start_date} onChange={e => {
                            const updated = [...formData.projects];
                            updated[idx].start_date = e.target.value;
                            setFormData({ ...formData, projects: updated });
                          }} />
                          <Input type="date" placeholder="End Date" value={proj.end_date} onChange={e => {
                            const updated = [...formData.projects];
                            updated[idx].end_date = e.target.value;
                            setFormData({ ...formData, projects: updated });
                          }} />
                          {formData.projects.length > 1 && (
                            <Button variant="ghost" size="sm" onClick={() => setFormData({ ...formData, projects: formData.projects.filter((_, i) => i !== idx) })}>Remove</Button>
                          )}
                        </div>
                      ))}
                      <Button variant="outline" size="sm" onClick={() => setFormData({ ...formData, projects: [...formData.projects, { name: '', description: '', url: '', technologies: '', start_date: '', end_date: '' }] })}>Add Project</Button>
                    </div>
                    {/* Social Links Section */}
                    <div>
                      <CardTitle>Social Links</CardTitle>
                      {formData.social_links.map((link, idx) => (
                        <div key={idx} className="p-2 border rounded mb-2 flex flex-col gap-2">
                          <Input placeholder="Platform (e.g., LinkedIn, GitHub)" value={link.platform} onChange={e => {
                            const updated = [...formData.social_links];
                            updated[idx].platform = e.target.value;
                            setFormData({ ...formData, social_links: updated });
                          }} />
                          <Input placeholder="URL" value={link.url} onChange={e => {
                            const updated = [...formData.social_links];
                            updated[idx].url = e.target.value;
                            setFormData({ ...formData, social_links: updated });
                          }} />
                          {formData.social_links.length > 1 && (
                            <Button variant="ghost" size="sm" onClick={() => setFormData({ ...formData, social_links: formData.social_links.filter((_, i) => i !== idx) })}>Remove</Button>
                          )}
                        </div>
                      ))}
                      <Button variant="outline" size="sm" onClick={() => setFormData({ ...formData, social_links: [...formData.social_links, { platform: '', url: '' }] })}>Add Social Link</Button>
                    </div>
                  </motion.div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button disabled={currentStep === 1} onClick={() => setCurrentStep((s) => s - 1)}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Previous
              </Button>

              {currentStep < steps.length ? (
                <Button onClick={() => setCurrentStep((s) => s + 1)}>
                  Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handleSubmit}>
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Finish & Save
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ProfileCreate;
