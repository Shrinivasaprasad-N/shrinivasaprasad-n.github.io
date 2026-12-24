import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { Certification, Education, Experience } from '../../types';

export function ExperienceTab({
  onChanged,
  notify,
}: {
  onChanged: () => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [editing, setEditing] = useState<{
    id?: number;
    company: string;
    role: string;
    duration: string;
    location: string;
    companySummary: string;
    responsibilitiesText: string;
    linkedSlugsText: string;
  } | null>(null);
  const [newEdu, setNewEdu] = useState({ degree: '', institution: '', university: '', duration: '', details: '' });
  const [newCert, setNewCert] = useState({ title: '', issuer: '', year: '', details: '' });

  const load = async () => {
    try {
      const res = await api.listExperiences();
      setExperiences(res.experiences);
      setEducation(res.education);
      setCertifications(res.certifications);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load experience.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveExp = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const payload = {
      company: editing.company,
      role: editing.role,
      duration: editing.duration,
      location: editing.location,
      companySummary: editing.companySummary,
      responsibilities: editing.responsibilitiesText.split('\n').map((s) => s.trim()).filter(Boolean),
      linkedProjectSlugs: editing.linkedSlugsText.split(',').map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing.id) {
        await api.updateExperience(editing.id, payload);
        notify('success', 'Experience updated.');
      } else {
        await api.createExperience(payload);
        notify('success', 'Experience added.');
      }
      setEditing(null);
      await load();
      onChanged();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save experience.');
    }
  };

  const handleAddEdu = async (e: FormEvent) => {
    e.preventDefault();
    if (!newEdu.degree) return;
    try {
      await api.createEducation(newEdu);
      setNewEdu({ degree: '', institution: '', university: '', duration: '', details: '' });
      await load();
      onChanged();
      notify('success', 'Education added.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to add education.');
    }
  };

  const handleAddCert = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCert.title) return;
    try {
      await api.createCertification(newCert);
      setNewCert({ title: '', issuer: '', year: '', details: '' });
      await load();
      onChanged();
      notify('success', 'Certification added.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to add certification.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Experiences */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-navy">Work Experience &amp; Internships</h2>
          <button
            type="button"
            onClick={() =>
              setEditing({
                company: '',
                role: '',
                duration: '',
                location: '',
                companySummary: '',
                responsibilitiesText: '',
                linkedSlugsText: '',
              })
            }
            className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-4 py-2 text-sm font-semibold text-navy-deep hover:bg-orange-hover"
          >
            <Plus className="h-4 w-4" /> Add Experience
          </button>
        </div>

        {editing && (
          <form onSubmit={handleSaveExp} className="space-y-3 rounded-2xl border-2 border-orange-accent/60 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-navy">{editing.id ? 'Edit Experience' : 'Add Experience'}</h3>
              <button type="button" onClick={() => setEditing(null)}><X className="h-5 w-5 text-navy/60" /></button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input required placeholder="Company" value={editing.company} onChange={(e) => setEditing({ ...editing, company: e.target.value })} className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
              <input required placeholder="Role" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
              <input placeholder="Duration (e.g. 2026 – Present)" value={editing.duration} onChange={(e) => setEditing({ ...editing, duration: e.target.value })} className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
              <input placeholder="Linked project slugs (comma-separated, e.g. datastow, raitha-rakshe)" value={editing.linkedSlugsText} onChange={(e) => setEditing({ ...editing, linkedSlugsText: e.target.value })} className="rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
            </div>
            <textarea rows={2} placeholder="Company summary" value={editing.companySummary} onChange={(e) => setEditing({ ...editing, companySummary: e.target.value })} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
            <textarea rows={4} placeholder="Responsibilities (one per line)" value={editing.responsibilitiesText} onChange={(e) => setEditing({ ...editing, responsibilitiesText: e.target.value })} className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-navy/20 px-4 py-2 text-xs font-semibold text-navy">Cancel</button>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-orange-accent px-4 py-2 text-xs font-semibold text-navy-deep"><Save className="h-3.5 w-3.5" /> Save</button>
            </div>
          </form>
        )}

        {experiences.map((exp) => (
          <div key={exp.id} className="rounded-2xl border border-sandal-border bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-navy">{exp.company}</h3>
                <p className="text-sm font-medium text-orange-accent">{exp.role} · {exp.duration}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      id: exp.id,
                      company: exp.company,
                      role: exp.role,
                      duration: exp.duration,
                      location: exp.location,
                      companySummary: exp.companySummary,
                      responsibilitiesText: exp.responsibilities.join('\n'),
                      linkedSlugsText: exp.linkedProjectSlugs.join(', '),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-sandal-cream"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Delete ${exp.company}?`)) return;
                    await api.deleteExperience(exp.id);
                    await load();
                    onChanged();
                    notify('success', 'Experience deleted.');
                  }}
                  className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm text-navy/75">{exp.companySummary}</p>
          </div>
        ))}
      </div>

      {/* Education */}
      <div className="rounded-2xl border border-sandal-border bg-white p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-navy">Education</h3>
        {education.map((ed) => (
          <div key={ed.id} className="flex items-start justify-between gap-3 rounded-xl border border-sandal-border bg-sandal-cream/40 p-4">
            <div>
              <p className="font-semibold text-navy">{ed.degree}</p>
              <p className="text-xs text-navy/70">{ed.institution} — {ed.university} ({ed.duration})</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Delete education entry?')) return;
                await api.deleteEducation(ed.id);
                await load();
                onChanged();
              }}
              className="text-red-600 hover:text-red-800"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <form onSubmit={handleAddEdu} className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
          <input placeholder="Degree" value={newEdu.degree} onChange={(e) => setNewEdu({ ...newEdu, degree: e.target.value })} className="rounded-lg border border-sandal-border px-3 py-2 text-sm text-navy" />
          <input placeholder="Institution" value={newEdu.institution} onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })} className="rounded-lg border border-sandal-border px-3 py-2 text-sm text-navy" />
          <input placeholder="University" value={newEdu.university} onChange={(e) => setNewEdu({ ...newEdu, university: e.target.value })} className="rounded-lg border border-sandal-border px-3 py-2 text-sm text-navy" />
          <input placeholder="Duration" value={newEdu.duration} onChange={(e) => setNewEdu({ ...newEdu, duration: e.target.value })} className="rounded-lg border border-sandal-border px-3 py-2 text-sm text-navy" />
          <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-sandal-cream sm:col-span-2">
            <Plus className="h-3.5 w-3.5" /> Add Education Entry
          </button>
        </form>
      </div>

      {/* Certifications */}
      <div className="rounded-2xl border border-sandal-border bg-white p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-navy">Certifications &amp; Recognition</h3>
        {certifications.map((c) => (
          <div key={c.id} className="flex items-start justify-between gap-3 rounded-xl border border-sandal-border bg-sandal-cream/40 p-4">
            <div>
              <p className="font-semibold text-navy">{c.title}</p>
              <p className="text-xs text-navy/70">{c.issuer} {c.year}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Delete certification?')) return;
                await api.deleteCertification(c.id);
                await load();
                onChanged();
              }}
              className="text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <form onSubmit={handleAddCert} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input placeholder="Title" value={newCert.title} onChange={(e) => setNewCert({ ...newCert, title: e.target.value })} className="rounded-lg border border-sandal-border px-3 py-2 text-sm text-navy" />
          <input placeholder="Issuer" value={newCert.issuer} onChange={(e) => setNewCert({ ...newCert, issuer: e.target.value })} className="rounded-lg border border-sandal-border px-3 py-2 text-sm text-navy" />
          <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-sandal-cream">
            <Plus className="h-3.5 w-3.5" /> Add Recognition
          </button>
        </form>
      </div>
    </div>
  );
}
