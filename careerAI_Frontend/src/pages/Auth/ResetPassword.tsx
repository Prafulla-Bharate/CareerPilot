import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { authService } from '@/services/auth.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import {
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  Compass,
  CheckCircle2,
  AlertTriangle,
  Check,
} from 'lucide-react';

const passwordRequirements = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'Contains uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Contains a number', test: (p: string) => /\d/.test(p) },
];

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const navigate = useNavigate();
  const { toast } = useToast();

  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [showPw, setShowPw] = useState({ new: false, confirm: false });
  const [isLoading, setIsLoading] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [tokenError, setTokenError] = useState(false);

  // Guard: if no token in URL, show error immediately
  useEffect(() => {
    if (!token) setTokenError(true);
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (form.new_password !== form.confirm_password) {
      toast({ title: "Passwords don't match", variant: 'destructive' });
      return;
    }

    const allMet = passwordRequirements.every((r) => r.test(form.new_password));
    if (!allMet) {
      toast({
        title: 'Password too weak',
        description: 'Please meet all password requirements.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword({ token, new_password: form.new_password, confirm_password: form.confirm_password });
      setSucceeded(true);
      // Auto-redirect to login after 3 s
      setTimeout(() => navigate('/login', { replace: true }), 3000);
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { error?: { details?: { token?: string[] }; message?: string } } };
      };
      const msg =
        err?.response?.data?.error?.details?.token?.[0] ||
        err?.response?.data?.error?.message ||
        'Password reset failed. The link may be invalid or expired.';
      const isTokenErr =
        msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('expired');
      if (isTokenErr) {
        setTokenError(true);
      } else {
        toast({ title: 'Reset failed', description: msg, variant: 'destructive' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ── Invalid / no token ───────────────────────────────────────────────────
  if (tokenError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-background">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center space-y-6"
        >
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
          </div>
          <h1 className="text-2xl font-semibold text-foreground">Invalid or expired link</h1>
          <p className="text-muted-foreground">
            This password reset link is no longer valid. Links expire after 1 hour and can only be used once.
          </p>
          <Link to="/forgot-password">
            <Button className="w-full">Request a new reset link</Button>
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to sign in
          </Link>
        </motion.div>
      </div>
    );
  }

  // ── Success ───────────────────────────────────────────────────────────────
  if (succeeded) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md text-center space-y-6"
        >
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <h1 className="text-2xl font-semibold text-foreground">Password reset!</h1>
          <p className="text-muted-foreground">
            Your password has been updated successfully. Redirecting you to sign in…
          </p>
          <Link to="/login">
            <Button className="w-full">Sign in now</Button>
          </Link>
        </motion.div>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md space-y-8"
      >
        {/* Logo */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-semibold text-foreground">
              Career<span className="text-primary">Pilot</span>
            </span>
          </Link>
          <h1 className="text-2xl font-semibold text-foreground">Set a new password</h1>
          <p className="mt-2 text-muted-foreground">
            Choose a strong password you haven't used before.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* New password */}
          <div className="space-y-2">
            <Label htmlFor="new_password">New Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="new_password"
                type={showPw.new ? 'text' : 'password'}
                placeholder="••••••••"
                value={form.new_password}
                onChange={(e) => setForm((f) => ({ ...f, new_password: e.target.value }))}
                className="pl-10 pr-10"
                required
                autoFocus
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => ({ ...s, new: !s.new }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPw.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {/* Requirements checklist */}
            {form.new_password && (
              <div className="space-y-1 pt-1">
                {passwordRequirements.map((req) => {
                  const met = req.test(form.new_password);
                  return (
                    <div key={req.label} className="flex items-center gap-2 text-xs">
                      <div
                        className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
                          met ? 'bg-green-500 text-white' : 'bg-muted'
                        }`}
                      >
                        {met && <Check className="w-2.5 h-2.5" />}
                      </div>
                      <span className={met ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}>
                        {req.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Confirm password */}
          <div className="space-y-2">
            <Label htmlFor="confirm_password">Confirm New Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="confirm_password"
                type={showPw.confirm ? 'text' : 'password'}
                placeholder="••••••••"
                value={form.confirm_password}
                onChange={(e) => setForm((f) => ({ ...f, confirm_password: e.target.value }))}
                className="pl-10 pr-10"
                required
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => ({ ...s, confirm: !s.confirm }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPw.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {form.confirm_password && (
              <p
                className={`text-xs flex items-center gap-1 ${
                  form.new_password === form.confirm_password
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-500'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                {form.new_password === form.confirm_password
                  ? 'Passwords match'
                  : 'Passwords do not match'}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={isLoading || form.new_password !== form.confirm_password}
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Resetting password…
              </div>
            ) : (
              'Reset password'
            )}
          </Button>
        </form>

        <div className="text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to sign in
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
