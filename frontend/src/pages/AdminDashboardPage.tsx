import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bird,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Settings,
  User,
  Wrench,
} from 'lucide-react';
import { api } from '../lib/api';
import type { AdminOverview, AdminUser, Profile } from '../types';
import { BrandLogo } from '../components/BrandLogo';
import { AdminLoginPage } from './AdminLoginPage';
import { ByteSettingsTab } from '../components/admin/ByteSettingsTab';
import { ExperienceTab } from '../components/admin/ExperienceTab';
import { LearningTab } from '../components/admin/LearningTab';
import { MessagesTab } from '../components/admin/MessagesTab';
import { ProfileTab } from '../components/admin/ProfileTab';
import { ProjectsTab } from '../components/admin/ProjectsTab';
import { ResumeTab } from '../components/admin/ResumeTab';
import { SettingsTab } from '../components/admin/SettingsTab';
import { SkillsTab } from '../components/admin/SkillsTab';

type TabKey =
  | 'overview'
  | 'profile'
  | 'resume'
  | 'projects'
  | 'skills'
  | 'experience'
  | 'learning'
  | 'messages'
  | 'byte'
  | 'settings';

const NAV_TABS: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'profile', label: 'Profile & Photo', icon: User },
  { key: 'resume', label: 'Resume PDF', icon: FileText },
  { key: 'projects', label: 'Projects', icon: FolderKanban },
  { key: 'skills', label: 'Skills', icon: Wrench },
  { key: 'experience', label: 'Experience', icon: Briefcase },
  { key: 'learning', label: 'Learning', icon: BookOpen },
  { key: 'messages', label: 'Messages', icon: Mail },
  { key: 'byte', label: 'BYTE Mascot Settings', icon: Bird },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export function AdminDashboardPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [tab, setTab] = useState<TabKey>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const [ov, pf] = await Promise.all([api.getOverview(), api.getPortfolio()]);
      setOverview(ov);
      setProfile(pf.profile);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    api
      .me()
      .then((res) => {
        if (res.authenticated && res.user) {
          setUser(res.user);
        }
      })
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (user) {
      refreshData();
    }
  }, [user, refreshData]);

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setOverview(null);
    setProfile(null);
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy text-sandal-cream font-mono text-xs uppercase tracking-widest">
        Verifying Session...
      </div>
    );
  }

  if (!user) {
    return <AdminLoginPage onAuthenticated={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-sandal-cream text-navy">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-sandal/15 bg-navy text-sandal-cream">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo monogram="SN." name="Admin Dashboard" light />
            <span className="hidden rounded-full border border-sandal/20 bg-navy-deep px-2.5 py-0.5 font-mono text-[10px] text-orange-accent sm:inline">
              {user.username}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sandal/25 px-3 py-1.5 text-xs font-semibold text-sandal-cream transition-colors hover:border-orange-accent hover:text-orange-accent"
            >
              View Site
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-accent px-3 py-1.5 text-xs font-semibold text-navy-deep hover:bg-orange-hover"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl ${
            toast.type === 'success'
              ? 'border-orange-accent/50 bg-navy text-sandal-cream'
              : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-orange-accent" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-sandal-border bg-white p-2 lg:flex-col">
            {NAV_TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              const unread = item.key === 'messages' ? overview?.counts.unreadMessages || 0 : 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-navy text-sandal-cream'
                      : 'text-navy/75 hover:bg-sandal-light hover:text-navy'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${active ? 'text-orange-accent' : 'text-navy/55'}`} />
                    {item.label}
                  </span>
                  {unread > 0 && (
                    <span className="rounded-full bg-orange-accent px-2 py-0.5 font-mono text-[10px] font-bold text-navy-deep">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Panel */}
        <main className="lg:col-span-9">
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-navy">Portfolio Overview</h1>
                <p className="text-sm text-navy/65">
                  All changes save directly to the backend database and reflect immediately on the public site.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: 'Projects', value: overview.counts.projects, action: 'projects' as TabKey },
                  { label: 'Skills', value: overview.counts.skills, action: 'skills' as TabKey },
                  { label: 'Learning Topics', value: overview.counts.learningTopics, action: 'learning' as TabKey },
                  { label: 'Unread Messages', value: overview.counts.unreadMessages, action: 'messages' as TabKey },
                ].map((card) => (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => setTab(card.action)}
                    className="rounded-2xl border border-sandal-border bg-white p-5 text-left transition-all hover:border-orange-accent hover:shadow-editorial"
                  >
                    <p className="font-display text-3xl font-bold text-navy">{card.value}</p>
                    <p className="mt-1 text-xs font-semibold text-navy/65">{card.label}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-sandal-border bg-white p-6">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-orange-accent">
                    Active Profile Photo
                  </p>
                  <p className="mt-2 font-display text-base font-bold text-navy">
                    {overview.photoName || 'No photo uploaded'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('profile')}
                    className="mt-4 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-sandal-cream hover:bg-navy-soft"
                  >
                    Manage Photo &amp; Profile
                  </button>
                </div>

                <div className="rounded-2xl border border-sandal-border bg-white p-6">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-orange-accent">
                    Active Resume PDF
                  </p>
                  <p className="mt-2 truncate font-display text-base font-bold text-navy">
                    {overview.activeResume?.originalName || 'No resume uploaded'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('resume')}
                    className="mt-4 rounded-lg bg-orange-accent px-4 py-2 text-xs font-semibold text-navy-deep hover:bg-orange-hover"
                  >
                    Replace Resume PDF
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'profile' && profile && (
            <ProfileTab
              profile={profile}
              onProfileChange={(next) => {
                setProfile(next);
                refreshData();
              }}
              notify={notify}
            />
          )}

          {tab === 'resume' && <ResumeTab onResumeUpdated={refreshData} notify={notify} />}
          {tab === 'projects' && <ProjectsTab onChanged={refreshData} notify={notify} />}
          {tab === 'skills' && <SkillsTab onChanged={refreshData} notify={notify} />}
          {tab === 'experience' && <ExperienceTab onChanged={refreshData} notify={notify} />}
          {tab === 'learning' && <LearningTab onChanged={refreshData} notify={notify} />}
          {tab === 'messages' && <MessagesTab onChanged={refreshData} notify={notify} />}
          {tab === 'byte' && <ByteSettingsTab notify={notify} />}
          {tab === 'settings' && profile && (
            <SettingsTab
              profile={profile}
              onProfileChange={(next) => {
                setProfile(next);
                refreshData();
              }}
              notify={notify}
            />
          )}
        </main>
      </div>
    </div>
  );
}
