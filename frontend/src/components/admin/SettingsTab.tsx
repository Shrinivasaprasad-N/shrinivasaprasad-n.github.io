import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Loader2, Save } from 'lucide-react';
import { api } from '../../lib/api';
import type { Profile } from '../../types';

export function SettingsTab({
  profile,
  onProfileChange,
  notify,
}: {
  profile: Profile;
  onProfileChange: (next: Profile) => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [headingLines, setHeadingLines] = useState(profile.heroHeadingLines.join('\n'));
  const [highlightWords, setHighlightWords] = useState(profile.heroHighlightWords.join(', '));
  const [aboutHeading, setAboutHeading] = useState(profile.aboutHeading);
  const [aboutParagraphs, setAboutParagraphs] = useState(profile.aboutParagraphs.join('\n\n'));
  const [aboutInterests, setAboutInterests] = useState(profile.aboutInterests.join(', '));
  const [philosophyHeading, setPhilosophyHeading] = useState(profile.philosophyHeading);
  const [philosophyQuote, setPhilosophyQuote] = useState(profile.philosophyQuote);
  const [footerTagline, setFooterTagline] = useState(profile.footerTagline);
  const [footerSignature, setFooterSignature] = useState(profile.footerSignature);
  const [seoTitle, setSeoTitle] = useState(profile.seoTitle);
  const [seoDescription, setSeoDescription] = useState(profile.seoDescription);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    setHeadingLines(profile.heroHeadingLines.join('\n'));
    setHighlightWords(profile.heroHighlightWords.join(', '));
    setAboutHeading(profile.aboutHeading);
    setAboutParagraphs(profile.aboutParagraphs.join('\n\n'));
    setAboutInterests(profile.aboutInterests.join(', '));
    setPhilosophyHeading(profile.philosophyHeading);
    setPhilosophyQuote(profile.philosophyQuote);
    setFooterTagline(profile.footerTagline);
    setFooterSignature(profile.footerSignature);
    setSeoTitle(profile.seoTitle);
    setSeoDescription(profile.seoDescription);
  }, [profile]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({
        heroHeadingLines: headingLines.split('\n').map((s) => s.trim()).filter(Boolean),
        heroHighlightWords: highlightWords.split(',').map((s) => s.trim()).filter(Boolean),
        aboutHeading,
        aboutParagraphs: aboutParagraphs.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean),
        aboutInterests: aboutInterests.split(',').map((s) => s.trim()).filter(Boolean),
        philosophyHeading,
        philosophyQuote,
        footerTagline,
        footerSignature,
        seoTitle,
        seoDescription,
      });
      onProfileChange(res.profile);
      notify('success', 'Website settings saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setChangingPwd(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      notify('success', res.message);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Password change failed.');
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSaveSettings} className="space-y-5 rounded-2xl border border-sandal-border bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sandal pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">Website Content &amp; SEO Settings</h2>
            <p className="text-sm text-navy/65">Edit hero headline, about section copy, philosophy quote, footer, and metadata.</p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-5 py-2.5 text-sm font-semibold text-navy-deep hover:bg-orange-hover disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Settings
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Hero Heading Lines (one per line)
            </label>
            <textarea rows={3} value={headingLines} onChange={(e) => setHeadingLines(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Highlighted Words (Orange, comma-separated)
            </label>
            <input value={highlightWords} onChange={(e) => setHighlightWords(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
            <label className="mb-1 mt-3 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              About Heading
            </label>
            <input value={aboutHeading} onChange={(e) => setAboutHeading(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
            About Paragraphs (separate with blank line)
          </label>
          <textarea rows={5} value={aboutParagraphs} onChange={(e) => setAboutParagraphs(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
        </div>

        <div>
          <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
            About Technical Interests (comma-separated)
          </label>
          <input value={aboutInterests} onChange={(e) => setAboutInterests(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Philosophy Heading
            </label>
            <input value={philosophyHeading} onChange={(e) => setPhilosophyHeading(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Philosophy Quote
            </label>
            <input value={philosophyQuote} onChange={(e) => setPhilosophyQuote(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Footer Tagline
            </label>
            <input value={footerTagline} onChange={(e) => setFooterTagline(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Footer Signature
            </label>
            <input value={footerSignature} onChange={(e) => setFooterSignature(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              SEO Page Title
            </label>
            <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              SEO Meta Description
            </label>
            <input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
        </div>
      </form>

      {/* Admin Security Card */}
      <form onSubmit={handlePasswordChange} className="space-y-4 rounded-2xl border border-sandal-border bg-white p-6">
        <div className="flex items-center gap-2 text-navy">
          <KeyRound className="h-5 w-5 text-orange-accent" />
          <h3 className="font-display text-base font-bold">Change Admin Password</h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="password"
            required
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3.5 py-2.5 text-sm text-navy"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3.5 py-2.5 text-sm text-navy"
          />
        </div>
        <button
          type="submit"
          disabled={changingPwd}
          className="inline-flex items-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-sandal-cream hover:bg-navy-soft disabled:opacity-60"
        >
          {changingPwd ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4 text-orange-accent" />}
          Update Password
        </button>
      </form>
    </div>
  );
}
