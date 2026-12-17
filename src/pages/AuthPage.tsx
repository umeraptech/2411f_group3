import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, KeyRound, Lock, Mail, Phone, Building2, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { UserRole } from '../types';

type AuthMode = 'login' | 'register' | 'forgot';

function getHomeForRole(role: UserRole): string {
  if (role === 'admin' || role === 'organizer') return '/admin/overview';
  if (role === 'exhibitor') return '/exhibitor/expos';
  return '/attendee/discover';
}

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@eventsphere.com', pass: 'Admin@123' },
  { role: 'Organizer', email: 'organizer@eventsphere.com', pass: 'Organizer@123' },
  { role: 'Exhibitor', email: 'exhibitor@eventsphere.com', pass: 'Exhibitor@123' },
  { role: 'Attendee', email: 'attendee@eventsphere.com', pass: 'Attendee@123' },
];

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState<UserRole>('attendee');

  // Forgot / Reset state
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetCode, setResetCode] = useState('');
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.fullName}`);
      navigate(getHomeForRole(user.role));
    } catch (err: any) {
      toast.error(err?.message || 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const user = await register({
        fullName,
        email,
        phone,
        companyName,
        password,
        confirmPassword,
        role,
      });
      toast.success('Account created successfully.');
      navigate(getHomeForRole(user.role));
    } catch (err: any) {
      toast.error(err?.message || 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest<{ message: string; demoResetCode?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      toast.success(res.message);
      if (res.demoResetCode) {
        setPreviewResetCode(res.demoResetCode);
        setResetCode(res.demoResetCode);
      }
      setResetStep('verify');
    } catch (err: any) {
      toast.error(err?.message || 'Could not process reset request.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, resetCode, newPassword }),
      });
      toast.success(res.message);
      setPassword('');
      setNewPassword('');
      setPreviewResetCode(null);
      setResetStep('request');
      setMode('login');
    } catch (err: any) {
      toast.error(err?.message || 'Password reset failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Architectural Panel */}
      <div className="hidden flex-col justify-between bg-[#0B1933] p-10 text-white lg:col-span-5 lg:flex">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to EventSphere Home</span>
          </Link>
          <div className="mt-10 font-display text-2xl font-bold tracking-tight">
            EventSphere Management
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-300">
            Role-based Expo and Trade Show operations platform for organizers, exhibitors, and attendees.
          </p>
        </div>

        {/* Academic Demo Credentials Helper */}
        <div className="rounded-xl border border-white/15 bg-white/5 p-5">
          <div className="text-xs font-semibold text-violet-300">
            Demo Credentials (Click to autofill Sign In)
          </div>
          <div className="mt-3 space-y-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                onClick={() => {
                  setMode('login');
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-left text-xs transition-colors hover:bg-white/10"
              >
                <span className="font-semibold text-white">{acc.role}</span>
                <span className="font-mono text-slate-300">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-col justify-center bg-slate-50 px-6 py-12 lg:col-span-7 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>EventSphere Home</span>
            </Link>
          </div>

          {/* Mode Tabs */}
          <div className="mb-6 flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-[#0B1933] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'register' ? 'bg-[#0B1933] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'forgot' ? 'bg-[#0B1933] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Reset Password
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h1 className="font-display text-xl font-bold text-[#0B1933]">Sign in to EventSphere</h1>
                  <p className="mt-1 text-xs text-slate-500">Enter your registered credentials to access your role portal.</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Email Address</label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Password</label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-violet-700 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-800 disabled:opacity-50"
                >
                  {busy ? 'Signing in...' : 'Sign In'}
                </button>

                {/* Mobile Demo Access */}
                <div className="border-t border-slate-100 pt-4 lg:hidden">
                  <p className="text-xs font-medium text-slate-600">Quick Demo Fill:</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {DEMO_ACCOUNTS.map((acc) => (
                      <button
                        key={acc.role}
                        type="button"
                        onClick={() => {
                          setEmail(acc.email);
                          setPassword(acc.pass);
                        }}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {acc.role}
                      </button>
                    ))}
                  </div>
                </div>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div>
                  <h1 className="font-display text-xl font-bold text-[#0B1933]">Create EventSphere Account</h1>
                  <p className="mt-1 text-xs text-slate-500">Select your operational role and complete your profile.</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Full Name</label>
                  <div className="relative mt-1">
                    <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Jordan Mercer"
                      className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Email Address</label>
                    <div className="relative mt-1">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@domain.com"
                        className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Phone Number</label>
                    <div className="relative mt-1">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 415 555 0190"
                        className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Company Name (Optional)</label>
                    <div className="relative mt-1">
                      <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Apex Robotics"
                        className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">User Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                    >
                      <option value="attendee">Attendee</option>
                      <option value="exhibitor">Exhibitor</option>
                      <option value="organizer">Organizer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Confirm Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 w-full rounded-lg bg-violet-700 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-800 disabled:opacity-50"
                >
                  {busy ? 'Creating Account...' : 'Register Account'}
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-xl font-bold text-[#0B1933]">Password Recovery</h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Request a one-time recovery code to reset your account password.
                  </p>
                </div>

                {resetStep === 'request' ? (
                  <form onSubmit={handleRequestReset} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Registered Email</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full rounded-lg bg-[#0B1933] py-2.5 text-sm font-semibold text-white hover:bg-[#162C56] disabled:opacity-50"
                    >
                      {busy ? 'Generating Code...' : 'Send Reset Code'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmReset} className="space-y-4">
                    {previewResetCode && (
                      <div className="rounded-lg border border-violet-200 bg-violet-50 p-3 text-xs text-violet-900">
                        Preview Reset Code: <span className="font-mono font-bold">{previewResetCode}</span>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Reset Code</label>
                      <div className="relative mt-1">
                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                          className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 font-mono text-sm focus:border-violet-600 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">New Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setResetStep('request')}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="flex-1 rounded-lg bg-violet-700 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                      >
                        {busy ? 'Updating...' : 'Reset Password'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
