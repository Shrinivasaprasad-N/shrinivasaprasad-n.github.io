import { motion } from 'framer-motion';
import { Calendar, Download, ExternalLink, FileText, HardDrive } from 'lucide-react';
import { formatBytes, formatDate } from '../lib/api';
import type { ResumeFile } from '../types';
import { SectionHeading } from './SectionHeading';

export function ResumeSection({ activeResume }: { activeResume: ResumeFile | null }) {
  const previewUrl = activeResume?.previewUrl || '/api/resume/file';
  const downloadUrl = activeResume?.downloadUrl || '/api/resume/file?download=1';

  return (
    <section id="resume" className="relative bg-sandal-cream py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            index="07"
            eyebrow="Curriculum Vitae"
            title="Resume & Credentials."
            description="Preview my latest uploaded resume right in the browser, open it full-screen, or download a copy."
          />

          <div className="flex flex-wrap gap-3">
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-navy/20 bg-white px-5 py-3 text-sm font-semibold text-navy transition-colors hover:border-orange-accent"
            >
              <ExternalLink className="h-4 w-4 text-orange-accent" />
              Open in New Tab
            </a>
            <a
              href={downloadUrl}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-5 py-3 text-sm font-semibold text-navy-deep shadow-orange-glow transition-all hover:bg-orange-hover hover:-translate-y-0.5"
            >
              <Download className="h-4 w-4" />
              Download Resume (PDF)
            </a>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.55 }}
          className="mt-10 overflow-hidden rounded-2xl border border-navy/15 bg-white shadow-editorial"
        >
          {/* Metadata Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sandal-border bg-navy px-5 py-3.5 text-sandal-cream sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-4 w-4 shrink-0 text-orange-accent" />
              <span className="truncate font-mono text-xs sm:text-sm">
                {activeResume?.originalName || 'Shrinivasaprasad_Resume.pdf'}
              </span>
            </div>
            {activeResume && (
              <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-sandal/75">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5 text-orange-accent" />
                  {formatBytes(activeResume.fileSize)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-orange-accent" />
                  Updated {formatDate(activeResume.uploadedAt)}
                </span>
              </div>
            )}
          </div>

          {activeResume ? (
            <div className="relative bg-sandal-light/60">
              {/* Desktop & capable browser PDF embed with graceful fallback */}
              <object
                data={`${previewUrl}#view=FitH`}
                type="application/pdf"
                aria-label="Shrinivasaprasad Naduvinamani Resume"
                className="hidden h-[780px] w-full md:block"
              >
                <div className="flex h-[320px] flex-col items-center justify-center px-6 text-center">
                  <FileText className="h-10 w-10 text-orange-accent" />
                  <p className="mt-3 font-display text-lg font-bold text-navy">
                    {activeResume.originalName}
                  </p>
                  <p className="mt-1 text-sm text-navy/70">
                    Your browser does not support inline PDF previews. Use the buttons above to open or download the PDF.
                  </p>
                </div>
              </object>
              {/* Friendly mobile PDF fallback card */}
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center md:hidden">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-orange-accent">
                  <FileText className="h-8 w-8" />
                </div>
                <p className="mt-4 font-display text-xl font-bold text-navy">
                  {activeResume.originalName}
                </p>
                <p className="mt-1.5 max-w-xs text-sm text-navy/70">
                  Mobile browsers handle PDF previews best in a dedicated tab or downloaded copy.
                </p>
                <div className="mt-6 flex flex-col gap-3 w-full max-w-xs">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-sandal-cream"
                  >
                    <ExternalLink className="h-4 w-4 text-orange-accent" />
                    View Resume PDF
                  </a>
                  <a
                    href={downloadUrl}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-accent px-5 py-3 text-sm font-semibold text-navy-deep"
                  >
                    <Download className="h-4 w-4" />
                    Download Resume
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-navy/70">
              No active resume has been uploaded yet.
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
