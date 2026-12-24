import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { LearningTopic } from '../../types';

const LEARNING_CATEGORIES = ['SYSTEMS', 'NETWORKING', 'SECURITY', 'DEVELOPMENT'];

export function LearningTab({
  onChanged,
  notify,
}: {
  onChanged: () => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [topics, setTopics] = useState<LearningTopic[]>([]);
  const [editing, setEditing] = useState<Partial<LearningTopic> | null>(null);

  const load = async () => {
    try {
      const res = await api.listLearning();
      setTopics(res.learningTopics);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load learning topics.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing?.title) return;
    try {
      if (editing.id) {
        await api.updateLearning(editing.id, editing);
        notify('success', 'Topic updated.');
      } else {
        await api.createLearning(editing);
        notify('success', 'Topic added.');
      }
      setEditing(null);
      await load();
      onChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not save topic.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">Learning &amp; Growth Topics</h2>
          <p className="text-sm text-navy/65">Add, update, or remove ongoing study topics.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ title: '', category: 'SYSTEMS', description: '', focusLevel: 'Ongoing Study' })}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-4 py-2 text-sm font-semibold text-navy-deep hover:bg-orange-hover"
        >
          <Plus className="h-4 w-4" /> Add Topic
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="space-y-3 rounded-2xl border-2 border-orange-accent/60 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-navy">{editing.id ? 'Edit Topic' : 'New Learning Topic'}</h3>
            <button type="button" onClick={() => setEditing(null)}><X className="h-5 w-5 text-navy/60" /></button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input required placeholder="Topic title" value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
            <select value={editing.category || 'SYSTEMS'} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy">
              {LEARNING_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input placeholder="Focus label (e.g. Hands-on Labs)" value={editing.focusLevel || ''} onChange={(e) => setEditing({ ...editing, focusLevel: e.target.value })} className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          </div>
          <textarea rows={2} placeholder="Short description" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-navy/20 px-4 py-2 text-xs font-semibold text-navy">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-orange-accent px-4 py-2 text-xs font-semibold text-navy-deep"><Save className="h-3.5 w-3.5" /> Save</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {topics.map((t) => (
          <div key={t.id} className="flex items-start justify-between gap-3 rounded-xl border border-sandal-border bg-white p-4">
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-orange-accent">
                {t.category} · {t.focusLevel}
              </span>
              <h3 className="mt-1 font-display text-base font-bold text-navy">{t.title}</h3>
              <p className="mt-1 text-xs text-navy/70">{t.description}</p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button type="button" onClick={() => setEditing(t)} className="rounded-md border border-sandal-border p-1.5 text-navy/70 hover:border-orange-accent"><Pencil className="h-3.5 w-3.5" /></button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Remove this topic?')) return;
                  await api.deleteLearning(t.id);
                  await load();
                  onChanged();
                }}
                className="rounded-md border border-red-200 bg-red-50 p-1.5 text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
