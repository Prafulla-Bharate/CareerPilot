import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import apiClient from '@/lib/axios';
import { profileService } from '@/services/profile.service';
import { analyticsService } from '@/services/analytics.service';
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
  Loader2,
  Rocket,
  TrendingUp
} from 'lucide-react';

const ONBOARDING_STORAGE_KEY = 'career_onboarding_progress';

type OnboardingMethod = 'manual' | 'resume';

const Onboarding = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [method, setMethod] = useState<OnboardingMethod>('manual');
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isParsingResume, setIsParsingResume] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    location: '',
    bio: '',
    linkedin_url: '',
    github_url: '',
    portfolio_url: '',
    experience_level: '',
    education: [{ degree: '', institution: '', field: '', startYear: '', endYear: '', grade: '' }],
    experience: [{ company: '', position: '', location: '', startDate: '', endDate: '', isCurrent: false, description: '' }],
    skills: [] as string[],
    interests: [] as string[],
    career_goal: '',
    target_roles: [] as string[]
  });

  const [newSkill, setNewSkill] = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [newRole, setNewRole] = useState('');

  // Load saved onboarding progress from localStorage
  useEffect(() => {
    const savedProgress = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (savedProgress) {
      try {
        const parsed = JSON.parse(savedProgress);
        if (parsed.currentStep) setCurrentStep(parsed.currentStep);
        if (parsed.method === 'manual' || parsed.method === 'resume') setMethod(parsed.method);
        if (parsed.formData) setFormData(prev => ({ ...prev, ...parsed.formData }));
      } catch (error) {
        console.error('Failed to load saved onboarding progress:', error);
      }
    }
  }, []);

  // Save progress to localStorage when state changes
  useEffect(() => {
    if (currentStep > 1 || formData.first_name) {
      const progressData = {
        method,
        currentStep,
        formData,
        timestamp: Date.now(),
      };
      localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(progressData));
    }
  }, [method, currentStep, formData]);

  // Clear saved progress on successful completion
  const clearSavedProgress = () => {
    localStorage.removeItem(ONBOARDING_STORAGE_KEY);
  };

  const [showMethodSelector, setShowMethodSelector] = useState(!formData.first_name);

  const steps = [
    { id: 1, title: 'Personal Info', icon: User },
    { id: 2, title: 'Education', icon: GraduationCap },
    { id: 3, title: 'Experience', icon: Briefcase },
    { id: 4, title: 'Skills & Goals', icon: Target },
  ];

  const addEducation = () => {
    setFormData(prev => ({
      ...prev,
      education: [...prev.education, { degree: '', institution: '', field: '', startYear: '', endYear: '', grade: '' }]
    }));
  };

  const removeEducation = (index: number) => {
    setFormData(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index)
    }));
  };

  const addExperience = () => {
    setFormData(prev => ({
      ...prev,
      experience: [...prev.experience, { company: '', position: '', location: '', startDate: '', endDate: '', isCurrent: false, description: '' }]
    }));
  };

  const removeExperience = (index: number) => {
    setFormData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index)
    }));
  };

  const addSkill = () => {
    if (newSkill.trim() && !formData.skills.includes(newSkill.trim())) {
      setFormData(prev => ({ ...prev, skills: [...prev.skills, newSkill.trim()] }));
      setNewSkill('');
    }
  };

  const addInterest = () => {
    if (newInterest.trim() && !formData.interests.includes(newInterest.trim())) {
      setFormData(prev => ({ ...prev, interests: [...prev.interests, newInterest.trim()] }));
      setNewInterest('');
    }
  };

  const addRole = () => {
    if (newRole.trim() && !formData.target_roles.includes(newRole.trim())) {
      setFormData(prev => ({ ...prev, target_roles: [...prev.target_roles, newRole.trim()] }));
      setNewRole('');
    }
  };

  const applyParsedData = (parsedData: any) => {
    setFormData(prev => ({
      ...prev,
      ...parsedData,
      skills: Array.isArray(parsedData?.skills) ? parsedData.skills : prev.skills,
      interests: Array.isArray(parsedData?.interests) ? parsedData.interests : prev.interests,
      target_roles: Array.isArray(parsedData?.target_roles) ? parsedData.target_roles : prev.target_roles,
      education: Array.isArray(parsedData?.education) && parsedData.education.length > 0
        ? parsedData.education
        : prev.education,
      experience: Array.isArray(parsedData?.experience) && parsedData.experience.length > 0
        ? parsedData.experience
        : prev.experience,
    }));
  };

  const handleResumeParse = async () => {
    if (!resumeFile) {
      toast({ title: 'Please upload a resume file first', variant: 'destructive' });
      return;
    }

    setIsParsingResume(true);
    try {
      const response = await profileService.parseResumeForOnboarding(resumeFile);
      const parsedData = response?.parsed_data || {};
      applyParsedData(parsedData);
      setCurrentStep(1);
      toast({
        title: 'Resume parsed successfully',
        description: 'We prefilled your profile. Review and edit before continuing.',
      });
    } catch (error) {
      console.error('Resume parse error:', error);
      toast({
        title: 'Could not parse resume',
        description: 'Try a different file format (PDF, DOCX, TXT) or continue manually.',
        variant: 'destructive',
      });
    } finally {
      setIsParsingResume(false);
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      // Update profile via profileService
      await profileService.updateProfile({
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone,
        location: formData.location,
        bio: formData.bio,
        linkedin_url: formData.linkedin_url,
        github_url: formData.github_url,
        portfolio_url: formData.portfolio_url,
        skills: formData.skills,
        interests: formData.interests,
        career_goal: formData.career_goal,
        target_roles: formData.target_roles,
        experience_level: formData.experience_level,
        onboarding_completed: true
      });

      // Save education
      for (const edu of formData.education) {
        if (edu.institution) {
          await profileService.addEducation({
            degree: edu.degree,
            institution: edu.institution,
            field_of_study: edu.field,
            start_year: edu.startYear ? parseInt(edu.startYear) : null,
            end_year: edu.endYear ? parseInt(edu.endYear) : null,
            grade: edu.grade
          });
        }
      }

      // Save experience
      for (const exp of formData.experience) {
        if (exp.company) {
          await profileService.addExperience({
            company: exp.company,
            position: exp.position,
            location: exp.location,
            start_date: exp.startDate || null,
            end_date: exp.isCurrent ? null : exp.endDate || null,
            is_current: exp.isCurrent,
            description: exp.description
          });
        }
      }

      // Log activity
      await analyticsService.logActivity({
        activity_type: 'onboarding_complete',
        activity_details: { method }
      });

      // Clear saved progress after successful completion
      clearSavedProgress();

      toast({ 
        title: 'Profile created successfully!', 
        description: 'Generating your career predictions...' 
      });
      navigate('/predictions');
    } catch (error) {
      console.error('Submit error:', error);
      toast({ title: 'Failed to save profile', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  // Show method selector first if no data entered yet
  if (showMethodSelector && !formData.first_name) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 md:p-8 flex items-center justify-center">
        <div className="max-w-2xl w-full">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex justify-center mb-4">
              <div className="bg-primary/10 p-3 rounded-full">
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl font-display font-bold text-foreground mb-3">Complete Your Profile</h1>
            <p className="text-lg text-muted-foreground">
              Choose how you'd like to set up your career guidance experience
            </p>
          </div>

          {/* Method Selection Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {/* Manual Method */}
            <Card 
              className="cursor-pointer border-2 transition-all hover:border-primary/50 hover:shadow-lg"
              onClick={() => {
                setMethod('manual');
                setShowMethodSelector(false);
                setCurrentStep(1);
              }}
            >
              <CardHeader className="text-center">
                <div className="flex justify-center mb-2">
                  <User className="w-8 h-8 text-primary" />
                </div>
                <CardTitle>Create Manually</CardTitle>
                <CardDescription>Build your profile step by step</CardDescription>
              </CardHeader>
              <CardContent className="text-center text-sm text-muted-foreground space-y-2">
                <p>✓ Full control over each field</p>
                <p>✓ Take your time to craft details</p>
                <p>✓ Edit anytime during setup</p>
              </CardContent>
            </Card>

            {/* Resume Method */}
            <Card 
              className="cursor-pointer border-2 border-primary/30 bg-primary/5 transition-all hover:border-primary hover:shadow-lg"
              onClick={() => setMethod('resume')}
            >
              <CardHeader className="text-center">
                <div className="flex justify-center mb-2">
                  <Rocket className="w-8 h-8 text-primary" />
                </div>
                <CardTitle>Upload Resume</CardTitle>
                <CardDescription>Auto-fill from your resume</CardDescription>
              </CardHeader>
              <CardContent className="text-center text-sm text-muted-foreground space-y-2">
                <p>✓ Fastest setup (1-2 minutes)</p>
                <p>✓ AI-powered extraction</p>
                <p>✓ Review & edit before confirming</p>
              </CardContent>
            </Card>
          </div>

          {/* Resume Upload Section - Shown when resume method selected */}
          {method === 'resume' && (
            <Card className="border-2 border-primary/30 bg-primary/5">
              <CardHeader>
                <CardTitle className="text-lg">Upload Your Resume</CardTitle>
                <CardDescription>Supported formats: PDF, DOCX, TXT, DOC, RTF</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative border-2 border-dashed border-primary/30 rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md,.doc,.rtf"
                    onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-2">
                    <div className="flex justify-center">
                      <Briefcase className="w-8 h-8 text-primary/60" />
                    </div>
                    <p className="font-semibold text-foreground">
                      {resumeFile ? resumeFile.name : 'Click to upload or drag and drop'}
                    </p>
                    {!resumeFile && <p className="text-sm text-muted-foreground">PDF, DOCX, or TXT file</p>}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button 
                    onClick={handleResumeParse} 
                    disabled={!resumeFile || isParsingResume}
                    className="flex-1"
                  >
                    {isParsingResume ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Parsing...
                      </>
                    ) : (
                      <>
                        <Rocket className="w-4 h-4 mr-2" />
                        Parse & Continue
                      </>
                    )}
                  </Button>
                  <Button 
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setMethod('manual');
                      setResumeFile(null);
                      setShowMethodSelector(false);
                      setCurrentStep(1);
                    }}
                  >
                    Manual Instead
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Help Text */}
          <div className="text-center mt-8">
            <p className="text-sm text-muted-foreground">
              You can update your profile anytime after onboarding
            </p>
          </div>
        </div>
      </div>
    );
  }

  const progress = (currentStep / steps.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-display font-bold text-foreground">Complete Your Profile</h1>
          <p className="text-muted-foreground mt-2">Step {currentStep} of {steps.length}</p>
        </div>

        {/* Progress */}
        <div className="space-y-4">
          <div className="flex justify-between">
            {steps.map((step) => (
              <div key={step.id} className={`flex items-center gap-2 ${step.id <= currentStep ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  step.id < currentStep ? 'bg-primary text-primary-foreground' :
                  step.id === currentStep ? 'bg-primary/20 text-primary border-2 border-primary' :
                  'bg-muted text-muted-foreground'
                }`}>
                  {step.id < currentStep ? <CheckCircle2 className="w-5 h-5" /> : <step.icon className="w-5 h-5" />}
                </div>
                <span className="hidden sm:inline text-sm font-medium">{step.title}</span>
              </div>
            ))}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Content */}
        <Card className="shadow-lg">
          <CardContent className="p-6">
            <AnimatePresence mode="wait">
              {/* Resume Upload Step - removed */}

              {/* Personal Info Step */}
              {currentStep === 1 && (
                <motion.div
                  key="personal"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <CardTitle>Personal Information</CardTitle>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>First Name *</Label>
                      <Input value={formData.first_name} onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))} placeholder="John" />
                    </div>
                    <div className="space-y-2">
                      <Label>Last Name *</Label>
                      <Input value={formData.last_name} onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))} placeholder="Doe" />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone</Label>
                      <Input value={formData.phone} onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))} placeholder="+1 (555) 000-0000" />
                    </div>
                    <div className="space-y-2">
                      <Label>Location</Label>
                      <Input value={formData.location} onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))} placeholder="City, Country" />
                    </div>
                    <div className="space-y-2">
                      <Label>LinkedIn URL</Label>
                      <Input value={formData.linkedin_url} onChange={(e) => setFormData(prev => ({ ...prev, linkedin_url: e.target.value }))} placeholder="https://linkedin.com/in/..." />
                    </div>
                    <div className="space-y-2">
                      <Label>GitHub URL</Label>
                      <Input value={formData.github_url} onChange={(e) => setFormData(prev => ({ ...prev, github_url: e.target.value }))} placeholder="https://github.com/..." />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Bio / Summary</Label>
                      <Textarea 
                        value={formData.bio} 
                        onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))} 
                        placeholder="Brief description about yourself..."
                        rows={3}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Education Step */}
              {currentStep === 2 && (
                <motion.div
                  key="education"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="flex justify-between items-center">
                    <CardTitle>Education</CardTitle>
                    <Button variant="outline" size="sm" onClick={addEducation}>
                      <Plus className="w-4 h-4 mr-1" /> Add More
                    </Button>
                  </div>
                  {formData.education.map((edu, index) => (
                    <div key={index} className="p-4 border rounded-lg space-y-4 bg-muted/30">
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
                          <Label>Degree</Label>
                          <Input 
                            placeholder="e.g., Bachelor's in Computer Science" 
                            value={edu.degree} 
                            onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].degree = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Institution</Label>
                          <Input 
                            placeholder="University name" 
                            value={edu.institution} 
                            onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].institution = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Start Year</Label>
                          <Input 
                            type="number" 
                            placeholder="2020" 
                            value={edu.startYear} 
                            onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].startYear = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>End Year</Label>
                          <Input 
                            type="number" 
                            placeholder="2024" 
                            value={edu.endYear} 
                            onChange={(e) => {
                              const updated = [...formData.education];
                              updated[index].endYear = e.target.value;
                              setFormData({ ...formData, education: updated });
                            }} 
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {/* Experience Step */}
              {currentStep === 3 && (
                <motion.div
                  key="experience"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="flex justify-between items-center">
                    <CardTitle>Work Experience (Optional)</CardTitle>
                    <Button variant="outline" size="sm" onClick={addExperience}>
                      <Plus className="w-4 h-4 mr-1" /> Add More
                    </Button>
                  </div>
                  {formData.experience.map((exp, index) => (
                    <div key={index} className="p-4 border rounded-lg space-y-4 bg-muted/30">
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
                          <Label>Company</Label>
                          <Input 
                            placeholder="Company name" 
                            value={exp.company} 
                            onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].company = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }} 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Position</Label>
                          <Input 
                            placeholder="Job title" 
                            value={exp.position} 
                            onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].position = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }} 
                          />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                          <Label>Description</Label>
                          <Textarea 
                            placeholder="Describe your responsibilities..." 
                            value={exp.description} 
                            onChange={(e) => {
                              const updated = [...formData.experience];
                              updated[index].description = e.target.value;
                              setFormData({ ...formData, experience: updated });
                            }}
                            rows={2}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {/* Goals Step */}
              {currentStep === 4 && (
                <motion.div
                  key="goals"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <CardTitle>Skills & Career Goals</CardTitle>
                  
                  {/* Skills */}
                  <div className="space-y-3">
                    <Label>Your Skills</Label>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Add a skill (e.g., Python, React, Data Analysis)" 
                        value={newSkill} 
                        onChange={(e) => setNewSkill(e.target.value)} 
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())} 
                      />
                      <Button onClick={addSkill} type="button">Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {formData.skills.map((skill) => (
                        <Badge 
                          key={skill} 
                          variant="secondary" 
                          className="px-3 py-1 cursor-pointer hover:bg-destructive/20"
                          onClick={() => setFormData(prev => ({ ...prev, skills: prev.skills.filter(s => s !== skill) }))}
                        >
                          {skill} ×
                        </Badge>
                      ))}
                      {formData.skills.length === 0 && (
                        <p className="text-sm text-muted-foreground">No skills added yet</p>
                      )}
                    </div>
                  </div>

                  {/* Target Roles */}
                  <div className="space-y-3">
                    <Label>Target Roles (What do you want to become?)</Label>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="e.g., Software Engineer, Data Scientist" 
                        value={newRole} 
                        onChange={(e) => setNewRole(e.target.value)} 
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addRole())} 
                      />
                      <Button onClick={addRole} type="button">Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {formData.target_roles.map((role) => (
                        <Badge 
                          key={role} 
                          className="px-3 py-1 cursor-pointer bg-primary/20 text-primary hover:bg-destructive/20"
                          onClick={() => setFormData(prev => ({ ...prev, target_roles: prev.target_roles.filter(r => r !== role) }))}
                        >
                          {role} ×
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Career Goal */}
                  <div className="space-y-2">
                    <Label>Career Goal (Long-term vision)</Label>
                    <Textarea 
                      placeholder="Describe your career aspirations... e.g., 'I want to become a senior full-stack developer at a tech company within 3 years'" 
                      value={formData.career_goal} 
                      onChange={(e) => setFormData(prev => ({ ...prev, career_goal: e.target.value }))} 
                      rows={3} 
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between items-center">
          <div>
            <Button 
              variant="outline" 
              onClick={() => {
                if (currentStep === 1) {
                  setShowMethodSelector(true);
                  setResumeFile(null);
                } else {
                  setCurrentStep(Math.max(1, currentStep - 1));
                }
              }}
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> 
              {currentStep === 1 ? 'Change Method' : 'Previous'}
            </Button>
          </div>
          {currentStep < steps.length ? (
            <Button onClick={() => setCurrentStep(Math.min(steps.length, currentStep + 1))}>
              Next <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit} 
              disabled={isLoading}
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mr-2" />
              )}
              Complete & Get Career Predictions
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Onboarding;