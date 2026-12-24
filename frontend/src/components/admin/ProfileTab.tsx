import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, Plus, Save, Trash2, Upload, User } from 'lucide-react';
import { api } from '../../lib/api';
import type { Profile, StatItem } from '../../types';

export function ProfileTab({
  profile,
  onProfileChange,
  notify,
}: {
  profile: Profile;
  onProfileChange: (next: Profile) => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const handleSelectPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      notify('error', 'Please choose a JPEG, JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Image must be 5 MB or smaller.');
      return;
    }
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleUploadPhoto = async () => {
    if (!photoFile) return;
    setUploadingPhoto(true);
    try {
      const res = await api.uploadProfilePhoto(photoFile);
      onProfileChange(res.profile);
      setPhotoFile(null);
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
        setPhotoPreview(null);
      }
      notify('success', 'Profile photo updated across the portfolio.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!window.confirm('Remove the current profile photograph?')) return;
    setUploadingPhoto(true);
    try {
      const res = await api.deleteProfilePhoto();
      onProfileChange(res.profile);
      notify('success', 'Profile photo removed.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to remove photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile(form);
      onProfileChange(res.profile);
      notify('success', res.message);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const updateStat = (idx: number, key: keyof StatItem, value: string) => {
    const next = [...form.aboutStats];
    next[idx] = { ...next[idx], [key]: value };
    setForm({ ...form, aboutStats: next });
  };

  const displayedPhoto = photoPreview || profile.profilePhotoUrl;

  return (
    <div className="space-y-8">
      {/* Photo Management Card */}
      <div className="rounded-2xl border border-sandal-border bg-white p-6">
        <h2 className="font-display text-lg font-bold text-navy">Profile Photograph</h2>
        <p className="mt-1 text-sm text-navy/65">
          Accepts JPEG, JPG, PNG, or WebP (max 5 MB). Saving updates the hero portrait immediately.
        </p>

        <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative h-44 w-36 shrink-0 overflow-hidden rounded-xl border-2 border-sandal-border bg-navy">
            {displayedPhoto ? (
              <img
                src={displayedPhoto}
                alt="Profile preview"
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sandal/50">
                <User className="h-10 w-10" />
              </div>
            )}
            {photoPreview && (
              <span className="absolute bottom-1.5 inset-x-1.5 rounded bg-orange-accent px-1.5 py-0.5 text-center font-mono text-[10px] font-bold text-navy-deep">
                Unsaved Preview
              </span>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-mono text-navy/60">
              Current file: {profile.profilePhotoOriginal || 'None uploaded'}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-navy/20 bg-sandal-cream px-4 py-2 text-sm font-semibold text-navy hover:border-orange-accent">
                <Upload className="h-4 w-4 text-orange-accent" />
                Choose New Photo
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleSelectPhoto}
                />
              </label>

              {photoFile && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={handleUploadPhoto}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-4 py-2 text-sm font-semibold text-navy-deep hover:bg-orange-hover disabled:opacity-60"
                >
                  {uploadingPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Photo
                </button>
              )}

              {profile.profilePhotoUrl && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Personal Information Form */}
      <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-sandal-border bg-white p-6">
        <div className="flex items-center justify-between gap-4 border-b border-sandal/80 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">Personal Information &amp; Links</h2>
            <p className="text-sm text-navy/65">Updates hero, about, contact, and footer details.</p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-5 py-2.5 text-sm font-semibold text-navy-deep hover:bg-orange-hover disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full Name" value={form.fullName} onChange={(v) => setForm({ ...form, fullName: v })} />
          <Field label="Short Name (Navbar)" value={form.shortName} onChange={(v) => setForm({ ...form, shortName: v })} />
          <Field label="Monogram" value={form.monogram} onChange={(v) => setForm({ ...form, monogram: v })} />
          <Field label="Primary Title" value={form.primaryTitle} onChange={(v) => setForm({ ...form, primaryTitle: v })} />
          <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <Field label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <Field label="Location" value={form.location} onChange={(v) => setForm({ ...form, location: v })} />
          <Field label="Hero Eyebrow" value={form.heroEyebrow} onChange={(v) => setForm({ ...form, heroEyebrow: v })} />
          <Field label="GitHub URL" value={form.githubUrl} onChange={(v) => setForm({ ...form, githubUrl: v })} />
          <Field label="LinkedIn URL" value={form.linkedinUrl} onChange={(v) => setForm({ ...form, linkedinUrl: v })} />
        </div>

        <div>
          <label className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
            Hero Short Introduction
          </label>
          <textarea
            rows={3}
            value={form.heroIntro}
            onChange={(e) => setForm({ ...form, heroIntro: e.target.value })}
            className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3.5 py-2.5 text-sm text-navy focus:border-orange-accent focus:bg-white focus:outline-none"
          />
        </div>

        {/* Editable Factual Statistics */}
        <div className="border-t border-sandal/80 pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-navy/75">
              About Statistics Cards
            </h3>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  aboutStats: [...form.aboutStats, { value: '', label: '', detail: '' }],
                })
              }
              className="inline-flex items-center gap-1 rounded-md border border-navy/20 px-2.5 py-1 text-xs font-semibold text-navy hover:border-orange-accent"
            >
              <Plus className="h-3.5 w-3.5" /> Add Stat
            </button>
          </div>
          <div className="space-y-3">
            {form.aboutStats.map((stat, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 rounded-xl border border-sandal-border bg-sandal-cream/40 p-3 sm:grid-cols-12">
                <input
                  value={stat.value}
                  onChange={(e) => updateStat(idx, 'value', e.target.value)}
                  placeholder="Value (e.g. 5)"
                  className="rounded-md border border-sandal-border bg-white px-3 py-2 text-sm text-navy sm:col-span-2"
                />
                <input
                  value={stat.label}
                  onChange={(e) => updateStat(idx, 'label', e.target.value)}
                  placeholder="Label"
                  className="rounded-md border border-sandal-border bg-white px-3 py-2 text-sm text-navy sm:col-span-4"
                />
                <input
                  value={stat.detail}
                  onChange={(e) => updateStat(idx, 'detail', e.target.value)}
                  placeholder="Short factual detail"
                  className="rounded-md border border-sandal-border bg-white px-3 py-2 text-sm text-navy sm:col-span-5"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, aboutStats: form.aboutStats.filter((_, i) => i !== idx) })
                  }
                  className="inline-flex items-center justify-center rounded-md border border-red-200 bg-red-50 px-2 text-red-700 hover:bg-red-100 sm:col-span-1"
                  aria-label="Remove stat"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3.5 py-2.5 text-sm text-navy focus:border-orange-accent focus:bg-white focus:outline-none"
      />
    </div>
  );
}
