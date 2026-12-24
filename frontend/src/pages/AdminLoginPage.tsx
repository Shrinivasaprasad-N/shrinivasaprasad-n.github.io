import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import type { AdminUser } from '../types';
import { BrandLogo } from '../components/BrandLogo';

export function AdminLoginPage({ onAuthenticated }: { onAuthenticated: (user: AdminUser) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.login(username.trim(), password);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy px-4 py-12 text-sandal-cream">
      <div className="pointer-events-none fixed inset-0 bg-navy-grid opacity-55" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <BrandLogo monogram="SN." name="Portfolio Admin" light />
        </div>

        <div className="rounded-2xl border border-sandal/20 bg-navy-deep/85 p-7 shadow-editorial-lg backdrop-blur-sm sm:p-8">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-orange-accent">
            <ShieldCheck className="h-4 w-4" />
            Protected Route
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-sandal-cream">Sign In</h1>
          <p className="mt-1.5 text-sm text-sandal/70">
            Manage profile photo, resume PDF, projects, skills, experience, and site settings.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-sandal/80"
              >
                Username or Email
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-sandal/25 bg-navy px-4 py-2.5 text-sm text-sandal-cream placeholder:text-sandal/40 focus:border-orange-accent focus:outline-none focus:ring-2 focus:ring-orange-accent/30"
                placeholder="admin"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-sandal/80"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-sandal/25 bg-navy px-4 py-2.5 text-sm text-sandal-cream placeholder:text-sandal/40 focus:border-orange-accent focus:outline-none focus:ring-2 focus:ring-orange-accent/30"
                placeholder="Enter your password"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-400/40 bg-red-950/60 px-3.5 py-2.5 text-sm text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-accent px-5 py-3 text-sm font-semibold text-navy-deep shadow-orange-glow transition-all hover:bg-orange-hover disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Sign In to Dashboard
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-sandal/55">
            First time? Run <code className="rounded bg-navy px-1.5 py-0.5 font-mono text-sandal/80">python seed.py --create-admin</code> inside <code className="font-mono">backend/</code>.
          </p>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sandal/70 transition-colors hover:text-orange-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Portfolio
          </Link>
        </div>
      </div>
    </div>
  );
}
