import { useEffect, useState, type ChangeEvent } from 'react';
import { CheckCircle2, Download, ExternalLink, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { api, formatBytes, formatDate } from '../../lib/api';
import type { ResumeFile } from '../../types';

export function ResumeTab({
  onResumeUpdated,
  notify,
}: {
  onResumeUpdated: () => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [resumes, setResumes] = useState<ResumeFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.listResumes();
      setResumes(res.resumes);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load resumes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      notify('error', 'Only PDF (.pdf) files are allowed.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify('error', 'Resume PDF must be 10 MB or smaller.');
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    try {
      await api.uploadResume(selectedFile, true);
      setSelectedFile(null);
      await load();
      onResumeUpdated();
      notify('success', 'New resume uploaded and set as active! Public download buttons updated.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Resume upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleActivate = async (id: number) => {
    try {
      await api.activateResume(id);
      await load();
      onResumeUpdated();
      notify('success', 'Active resume switched.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to activate resume.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this resume version permanently?')) return;
    try {
      await api.deleteResume(id);
      await load();
      onResumeUpdated();
      notify('success', 'Resume deleted.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete resume.');
    }
  };

  const active = resumes.find((r) => r.isActive);

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <div className="rounded-2xl border border-sandal-border bg-white p-6">
        <h2 className="font-display text-lg font-bold text-navy">Upload / Replace Resume PDF</h2>
        <p className="mt-1 text-sm text-navy/65">
          Only valid PDF files up to 10 MB are accepted. Uploading replaces the active public resume immediately.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-navy/20 bg-sandal-cream px-4 py-2.5 text-sm font-semibold text-navy hover:border-orange-accent">
            <Upload className="h-4 w-4 text-orange-accent" />
            {selectedFile ? selectedFile.name : 'Choose PDF Resume'}
            <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleFileChange} />
          </label>

          {selectedFile && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleUpload}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-5 py-2.5 text-sm font-semibold text-navy-deep hover:bg-orange-hover disabled:opacity-60"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Upload &amp; Set Active
            </button>
          )}
        </div>
      </div>

      {/* Stored Versions */}
      <div className="rounded-2xl border border-sandal-border bg-white p-6">
        <h3 className="font-display text-base font-bold text-navy">Uploaded Versions</h3>
        {loading ? (
          <p className="mt-4 text-sm text-navy/60">Loading resumes...</p>
        ) : resumes.length === 0 ? (
          <p className="mt-4 text-sm text-navy/60">No resume uploaded yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {resumes.map((r) => (
              <div
                key={r.id}
                className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
                  r.isActive ? 'border-orange-accent bg-orange-soft/25' : 'border-sandal-border bg-sandal-cream/40'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy text-orange-accent">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-navy">{r.originalName}</p>
                      {r.isActive && (
                        <span className="rounded-full bg-orange-accent px-2 py-0.5 font-mono text-[10px] font-bold text-navy-deep">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-navy/60">
                      {formatBytes(r.fileSize)} · Uploaded {formatDate(r.uploadedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={r.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-navy/15 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:border-orange-accent"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Preview
                  </a>
                  <a
                    href={r.downloadUrl}
                    className="inline-flex items-center gap-1 rounded-md border border-navy/15 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:border-orange-accent"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                  {!r.isActive && (
                    <button
                      type="button"
                      onClick={() => handleActivate(r.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-sandal-cream hover:bg-navy-soft"
                    >
                      Set Active
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    aria-label="Delete resume"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Preview */}
      {active && (
        <div className="overflow-hidden rounded-2xl border border-sandal-border bg-white">
          <div className="border-b border-sandal-border bg-navy px-5 py-3 text-xs font-mono text-sandal-cream">
            Active Public Preview — {active.originalName}
          </div>
          <iframe
            src={`${active.previewUrl}#view=FitH`}
            title="Active Resume Preview"
            className="h-[520px] w-full border-0"
          />
        </div>
      )}
    </div>
  );
}
