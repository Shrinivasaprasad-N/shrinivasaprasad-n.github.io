import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { Project } from '../../types';

const VISUAL_THEMES = [
  { value: 'default', label: 'Default Navy Card' },
  { value: 'fancistore', label: 'FanciStore SaaS Ecosystem' },
  { value: 'datastow', label: 'DataStow Enterprise Pipeline' },
  { value: 'raitha-rakshe', label: 'Raitha Rakshe Mobile App' },
  { value: 'redflow', label: 'RedFlow Healthcare Dashboard' },
  { value: 'cropconnect', label: 'CropConnect Marketplace Flow' },
];

type Draft = {
  id?: number;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  tagline: string;
  description: string;
  techStackText: string;
  featuresText: string;
  contributionsText: string;
  highlightsText: string;
  liveUrl: string;
  liveLabel: string;
  githubUrl: string;
  playStoreUrl: string;
  visualTheme: string;
  statusBadge: string;
  isFeatured: boolean;
  displayOrder: number;
};

function toDraft(p?: Project): Draft {
  return {
    id: p?.id,
    slug: p?.slug || '',
    title: p?.title || '',
    subtitle: p?.subtitle || '',
    category: p?.category || '',
    tagline: p?.tagline || '',
    description: p?.description || '',
    techStackText: (p?.techStack || []).join(', '),
    featuresText: (p?.features || []).join('\n'),
    contributionsText: (p?.contributions || []).join('\n'),
    highlightsText: (p?.highlights || []).join('\n'),
    liveUrl: p?.liveUrl || '',
    liveLabel: p?.liveLabel || 'Visit Live Website',
    githubUrl: p?.githubUrl || '',
    playStoreUrl: p?.playStoreUrl || '',
    visualTheme: p?.visualTheme || 'default',
    statusBadge: p?.statusBadge || '',
    isFeatured: p ? p.isFeatured : true,
    displayOrder: p?.displayOrder || 1,
  };
}

export function ProjectsTab({
  onChanged,
  notify,
}: {
  onChanged: () => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.listProjects();
      setProjects(res.projects);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    const payload = {
      slug: draft.slug,
      title: draft.title,
      subtitle: draft.subtitle,
      category: draft.category,
      tagline: draft.tagline,
      description: draft.description,
      techStack: draft.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      features: draft.featuresText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      contributions: draft.contributionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      highlights: draft.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      liveUrl: draft.liveUrl,
      liveLabel: draft.liveLabel,
      githubUrl: draft.githubUrl,
      playStoreUrl: draft.playStoreUrl,
      visualTheme: draft.visualTheme,
      statusBadge: draft.statusBadge,
      isFeatured: draft.isFeatured,
      displayOrder: draft.displayOrder,
    };

    try {
      if (draft.id) {
        await api.updateProject(draft.id, payload);
        notify('success', 'Project updated.');
      } else {
        await api.createProject(payload);
        notify('success', 'Project created.');
      }
      setDraft(null);
      await load();
      onChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= projects.length) return;
    const next = [...projects];
    [next[index], next[target]] = [next[target], next[index]];
    setProjects(next);
    try {
      await api.reorderProjects(next.map((p) => p.id));
      onChanged();
      notify('success', 'Project order updated.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not reorder projects.');
      await load();
    }
  };

  const handleScreenshot = async (id: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await api.uploadProjectScreenshot(id, file);
      await load();
      onChanged();
      notify('success', 'Project screenshot uploaded.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Screenshot upload failed.');
    }
  };

  const handleRemoveScreenshot = async (id: number) => {
    try {
      await api.deleteProjectScreenshot(id);
      await load();
      onChanged();
      notify('success', 'Project screenshot removed (reverted to bespoke preview).');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to remove screenshot.');
    }
  };

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`Delete project "${title}"?`)) return;
    try {
      await api.deleteProject(id);
      await load();
      onChanged();
      notify('success', 'Project deleted.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete project.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">Projects Manager</h2>
          <p className="text-sm text-navy/65">
            Add, edit, reorder, upload screenshots, and configure live / Play Store / GitHub links.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDraft(toDraft())}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-4 py-2.5 text-sm font-semibold text-navy-deep hover:bg-orange-hover"
        >
          <Plus className="h-4 w-4" />
          Add Project
        </button>
      </div>

      {draft && (
        <form onSubmit={handleSave} className="rounded-2xl border-2 border-orange-accent/60 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-sandal pb-3">
            <h3 className="font-display text-base font-bold text-navy">
              {draft.id ? `Edit Project — ${draft.title}` : 'Create New Project'}
            </h3>
            <button type="button" onClick={() => setDraft(null)} className="text-navy/60 hover:text-navy">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Project Title *" value={draft.title} required onChange={(v) => setDraft({ ...draft, title: v })} />
            <Input label="Slug (optional)" value={draft.slug} onChange={(v) => setDraft({ ...draft, slug: v })} placeholder="e.g. fancistore" />
            <Input label="Subtitle" value={draft.subtitle} onChange={(v) => setDraft({ ...draft, subtitle: v })} />
            <Input label="Category *" value={draft.category} required onChange={(v) => setDraft({ ...draft, category: v })} />
            <Input label="Tagline" value={draft.tagline} onChange={(v) => setDraft({ ...draft, tagline: v })} />
            <Input label="Status Badge" value={draft.statusBadge} onChange={(v) => setDraft({ ...draft, statusBadge: v })} placeholder="e.g. Published on Play Store" />
            <Input label="Live Website URL" value={draft.liveUrl} onChange={(v) => setDraft({ ...draft, liveUrl: v })} placeholder="https://..." />
            <Input label="Live Button Label" value={draft.liveLabel} onChange={(v) => setDraft({ ...draft, liveLabel: v })} />
            <Input label="GitHub Repo URL" value={draft.githubUrl} onChange={(v) => setDraft({ ...draft, githubUrl: v })} placeholder="https://github.com/..." />
            <Input label="Google Play Store URL" value={draft.playStoreUrl} onChange={(v) => setDraft({ ...draft, playStoreUrl: v })} placeholder="https://play.google.com/store/apps/..." />
            <div>
              <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
                Built-in Preview Theme
              </label>
              <select
                value={draft.visualTheme}
                onChange={(e) => setDraft({ ...draft, visualTheme: e.target.value })}
                className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2.5 text-sm text-navy"
              >
                {VISUAL_THEMES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2.5 pt-6 text-sm font-medium text-navy">
              <input
                type="checkbox"
                checked={draft.isFeatured}
                onChange={(e) => setDraft({ ...draft, isFeatured: e.target.checked })}
                className="h-4 w-4 accent-orange-accent"
              />
              Mark as Featured Project
            </label>
          </div>

          <TextArea label="Description *" rows={3} value={draft.description} required onChange={(v) => setDraft({ ...draft, description: v })} />
          <Input label="Tech Stack (comma-separated)" value={draft.techStackText} onChange={(v) => setDraft({ ...draft, techStackText: v })} />
          <TextArea label="Key Features (one per line)" rows={3} value={draft.featuresText} onChange={(v) => setDraft({ ...draft, featuresText: v })} />
          <TextArea label="My Contributions (one per line)" rows={3} value={draft.contributionsText} onChange={(v) => setDraft({ ...draft, contributionsText: v })} />
          <TextArea label="Highlights / Notes (one per line)" rows={2} value={draft.highlightsText} onChange={(v) => setDraft({ ...draft, highlightsText: v })} />

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setDraft(null)} className="rounded-lg border border-navy/20 px-4 py-2 text-sm font-semibold text-navy">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-5 py-2 text-sm font-semibold text-navy-deep hover:bg-orange-hover disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Project
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-navy/60">Loading projects...</p>
      ) : (
        <div className="space-y-3">
          {projects.map((p, idx) => (
            <div key={p.id} className="flex flex-col gap-4 rounded-xl border border-sandal-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    className="rounded border border-sandal-border p-1 text-navy/70 hover:border-orange-accent disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === projects.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    className="rounded border border-sandal-border p-1 text-navy/70 hover:border-orange-accent disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-navy">{p.title}</h3>
                    {p.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-navy">
                        <Star className="h-3 w-3 text-orange-accent" /> Featured
                      </span>
                    )}
                    {p.screenshotUrl && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 font-mono text-[10px] text-sandal">
                        <ImageIcon className="h-3 w-3" /> Screenshot
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-navy/65">{p.category}</p>
                  {p.liveUrl && <p className="mt-0.5 truncate font-mono text-[11px] text-orange-accent">{p.liveUrl}</p>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-navy/15 bg-sandal-cream px-3 py-1.5 text-xs font-semibold text-navy hover:border-orange-accent">
                  <Upload className="h-3.5 w-3.5 text-orange-accent" />
                  {p.screenshotUrl ? 'Replace Image' : 'Upload Screenshot'}
                  <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => handleScreenshot(p.id, e)} />
                </label>
                {p.screenshotUrl && (
                  <button
                    type="button"
                    onClick={() => handleRemoveScreenshot(p.id)}
                    className="rounded-lg border border-sandal-border px-2.5 py-1.5 text-xs font-medium text-navy/75 hover:border-red-300 hover:text-red-700"
                  >
                    Clear Img
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDraft(toDraft(p))}
                  className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-sandal-cream hover:bg-navy-soft"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id, p.title)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  aria-label="Delete project"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
        {label}
      </label>
      <input
        type="text"
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2.5 text-sm text-navy focus:border-orange-accent focus:bg-white focus:outline-none"
      />
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows = 3,
  required,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
        {label}
      </label>
      <textarea
        rows={rows}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2.5 text-sm text-navy focus:border-orange-accent focus:bg-white focus:outline-none"
      />
    </div>
  );
}
