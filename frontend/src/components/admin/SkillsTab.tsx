import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { Skill } from '../../types';

const SKILL_CATEGORIES = [
  'Programming',
  'Backend Development',
  'Frontend Development',
  'Databases',
  'Developer Tools',
  'Additional Technical Interests',
  'AI Tools',
];

export function SkillsTab({
  onChanged,
  notify,
}: {
  onChanged: () => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [editing, setEditing] = useState<Partial<Skill> | null>(null);

  const load = async () => {
    try {
      const res = await api.listSkills();
      setSkills(res.skills);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load skills.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing?.name) return;
    try {
      if (editing.id) {
        await api.updateSkill(editing.id, editing);
        notify('success', 'Skill updated.');
      } else {
        await api.createSkill(editing);
        notify('success', 'Skill added.');
      }
      setEditing(null);
      await load();
      onChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save skill.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this skill?')) return;
    try {
      await api.deleteSkill(id);
      await load();
      onChanged();
      notify('success', 'Skill removed.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete skill.');
    }
  };

  const grouped = new Map<string, Skill[]>();
  skills.forEach((s) => {
    const arr = grouped.get(s.category) || [];
    arr.push(s);
    grouped.set(s.category, arr);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">Skills Manager</h2>
          <p className="text-sm text-navy/65">Organize practical skills separately from foundational or exploring interests.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ name: '', category: 'Programming', skillType: 'practical', note: '', iconKey: 'code' })}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-4 py-2.5 text-sm font-semibold text-navy-deep hover:bg-orange-hover"
        >
          <Plus className="h-4 w-4" /> Add Skill
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-2xl border-2 border-orange-accent/60 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-navy">{editing.id ? 'Edit Skill' : 'New Skill'}</h3>
            <button type="button" onClick={() => setEditing(null)}><X className="h-5 w-5 text-navy/60" /></button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              required
              placeholder="Skill name"
              value={editing.name || ''}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy"
            />
            <select
              value={editing.category || 'Programming'}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy"
            >
              {SKILL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={editing.skillType || 'practical'}
              onChange={(e) => setEditing({ ...editing, skillType: e.target.value })}
              className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy"
            >
              <option value="practical">Practical</option>
              <option value="foundational">Foundational</option>
              <option value="interest">Exploring / Interest</option>
              <option value="tool">Tool</option>
            </select>
            <input
              placeholder="Short note (optional)"
              value={editing.note || ''}
              onChange={(e) => setEditing({ ...editing, note: e.target.value })}
              className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-navy/20 px-4 py-2 text-xs font-semibold text-navy">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-orange-accent px-4 py-2 text-xs font-semibold text-navy-deep">
              <Save className="h-3.5 w-3.5" /> Save Skill
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {Array.from(grouped.entries()).map(([cat, list]) => (
          <div key={cat} className="rounded-2xl border border-sandal-border bg-white p-5">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-navy">{cat}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {list.map((s) => (
                <div key={s.id} className="inline-flex items-center gap-2 rounded-lg border border-sandal-border bg-sandal-cream/60 px-3 py-1.5 text-sm text-navy">
                  <span className="font-medium">{s.name}</span>
                  <span className="font-mono text-[10px] text-navy/50">{s.skillType}</span>
                  <button type="button" onClick={() => setEditing(s)} className="text-navy/60 hover:text-orange-accent" aria-label="Edit skill">
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={() => handleDelete(s.id)} className="text-navy/50 hover:text-red-600" aria-label="Delete skill">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
