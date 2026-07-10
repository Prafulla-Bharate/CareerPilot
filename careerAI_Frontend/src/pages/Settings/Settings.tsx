import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/hooks/use-toast';
import { authService } from '@/services/auth.service';
import {
  User,
  Palette,
  Lock,
  LogOut,
  Moon,
  Sun,
  Monitor,
  Eye,
  EyeOff,
  CheckCircle2,
  Loader2,
  ExternalLink,
} from 'lucide-react';

const Settings = () => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Password form
  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });
  const [pwLoading, setPwLoading] = useState(false);

  // Change password
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.new_password.length < 8) {
      toast({ title: 'Password too short', description: 'New password must be at least 8 characters.', variant: 'destructive' });
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_password) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    setPwLoading(true);
    try {
      await authService.changePassword(pwForm);
      toast({ title: 'Password updated', description: 'Your password has been changed successfully.' });
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: { details?: Record<string, string[]>; message?: string } } } };
      const details = err?.response?.data?.error?.details;
      const msg =
        details?.current_password?.[0] ||
        details?.new_password?.[0] ||
        details?.non_field_errors?.[0] ||
        err?.response?.data?.error?.message ||
        'Failed to update password.';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setPwLoading(false);
    }
  };

  // Password strength
  const pwStrength = (() => {
    const p = pwForm.new_password;
    if (!p) return null;
    const score = [p.length >= 8, /[A-Z]/.test(p), /[0-9]/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
    if (score <= 1) return { label: 'Weak',   color: 'bg-red-500',    width: 'w-1/4' };
    if (score === 2) return { label: 'Fair',   color: 'bg-yellow-500', width: 'w-2/4' };
    if (score === 3) return { label: 'Good',   color: 'bg-blue-500',   width: 'w-3/4' };
    return              { label: 'Strong', color: 'bg-green-500',  width: 'w-full' };
  })();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your account preferences</p>
        </div>

        <Tabs defaultValue="account" className="space-y-6">
          <TabsList className="grid grid-cols-3 w-full md:w-auto">
            <TabsTrigger value="account">  <User    className="w-4 h-4 mr-2" />Account   </TabsTrigger>
            <TabsTrigger value="appearance"><Palette className="w-4 h-4 mr-2" />Appearance</TabsTrigger>
            <TabsTrigger value="security"> <Lock    className="w-4 h-4 mr-2" />Security  </TabsTrigger>
          </TabsList>

          {/* Account Tab */}
          <TabsContent value="account" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
                <CardDescription>Your account details are managed from your profile page.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>First Name</Label>
                    <Input value={user?.first_name ?? ''} disabled readOnly />
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name</Label>
                    <Input value={user?.last_name ?? ''} disabled readOnly />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Email</Label>
                    <Input value={user?.email ?? ''} type="email" disabled readOnly />
                  </div>
                </div>
                <Button variant="outline" onClick={() => navigate('/profile')}>
                  <ExternalLink className="w-4 h-4 mr-2" />Edit Profile
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appearance Tab */}
          <TabsContent value="appearance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Theme</CardTitle>
                <CardDescription>Choose your preferred theme.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  {([
                    { value: 'light'  as const, label: 'Light',  Icon: Sun },
                    { value: 'dark'   as const, label: 'Dark',   Icon: Moon },
                    { value: 'system' as const, label: 'System', Icon: Monitor },
                  ]).map(({ value, label, Icon }) => (
                    <motion.button
                      key={value}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setTheme(value)}
                      className={`p-4 border rounded-lg text-center transition-colors ${
                        theme === value ? 'border-primary bg-primary/5' : 'hover:border-primary/50'
                      }`}
                    >
                      <Icon className={`w-6 h-6 mx-auto mb-2 ${theme === value ? 'text-primary' : 'text-muted-foreground'}`} />
                      <span className="font-medium">{label}</span>
                    </motion.button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>Update your account password.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current_password">Current Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="current_password"
                        type={showPw.current ? 'text' : 'password'}
                        placeholder="Current password"
                        value={pwForm.current_password}
                        onChange={(e) => setPwForm(prev => ({ ...prev, current_password: e.target.value }))}
                        className="pl-10 pr-10 bg-background text-foreground placeholder:text-muted-foreground"
                        required
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(p => ({ ...p, current: !p.current }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPw.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="new_password">New Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="new_password"
                        type={showPw.new ? 'text' : 'password'}
                        placeholder="New password (min 8 characters)"
                        value={pwForm.new_password}
                        onChange={(e) => setPwForm(prev => ({ ...prev, new_password: e.target.value }))}
                        className="pl-10 pr-10 bg-background text-foreground placeholder:text-muted-foreground"
                        required
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(p => ({ ...p, new: !p.new }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPw.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {pwStrength && (
                      <div className="space-y-1">
                        <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                          <div className={`h-full ${pwStrength.color} ${pwStrength.width} transition-all duration-300 rounded-full`} />
                        </div>
                        <p className="text-xs text-muted-foreground">Strength: <span className="font-medium">{pwStrength.label}</span></p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirm_password">Confirm New Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="confirm_password"
                        type={showPw.confirm ? 'text' : 'password'}
                        placeholder="Confirm new password"
                        value={pwForm.confirm_password}
                        onChange={(e) => setPwForm(prev => ({ ...prev, confirm_password: e.target.value }))}
                        className="pl-10 pr-10 bg-background text-foreground placeholder:text-muted-foreground"
                        required
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(p => ({ ...p, confirm: !p.confirm }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPw.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {pwForm.confirm_password && (
                      <p className={`text-xs flex items-center gap-1 ${
                        pwForm.new_password === pwForm.confirm_password
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-500'
                      }`}>
                        <CheckCircle2 className="w-3 h-3" />
                        {pwForm.new_password === pwForm.confirm_password ? 'Passwords match' : 'Passwords do not match'}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    disabled={pwLoading || pwForm.new_password !== pwForm.confirm_password}
                    className="w-full sm:w-auto"
                  >
                    {pwLoading
                      ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Updating...</>
                      : 'Update Password'
                    }
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active Sessions</CardTitle>
                <CardDescription>Manage devices where you are signed in.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Monitor className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <h4 className="font-medium">Current Session</h4>
                        <p className="text-sm text-muted-foreground">This browser and device</p>
                      </div>
                    </div>
                    <Badge variant="secondary">Active</Badge>
                  </div>
                </div>
                <Button variant="outline" className="w-full mt-4" onClick={logout}>
                  <LogOut className="w-4 h-4 mr-2" />Sign Out
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Settings;