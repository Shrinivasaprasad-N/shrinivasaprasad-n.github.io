import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Github,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Profile } from '../types';
import { SectionHeading } from './SectionHeading';

export function Contact({
  profile,
  onFormFocus,
  onSubmitSuccess,
}: {
  profile: Profile;
  onFormFocus?: () => void;
  onSubmitSuccess?: () => void;
}) {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSubmitting(true);
    try {
      const res = await api.submitContact(form);
      setStatus({ type: 'success', text: res.message });
      setForm({ name: '', email: '', subject: '', message: '' });
      onSubmitSuccess?.();
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send message. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="relative bg-sandal/65 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index="08"
          eyebrow="Get In Touch"
          title="Have an Idea? Let's Build Something."
          description="Open to software engineering internships, collaborative product building, and thoughtful technical conversations."
        />

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Contact Details */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            className="flex flex-col justify-between rounded-2xl bg-navy p-7 text-sandal-cream shadow-editorial sm:p-8 lg:col-span-5"
          >
            <div>
              <h3 className="font-display text-2xl font-bold text-sandal-cream">
                {profile.fullName}
              </h3>
              <p className="mt-1 text-sm text-orange-accent">{profile.primaryTitle}</p>

              <div className="mt-8 space-y-4">
                <a
                  href={`mailto:${profile.email}`}
                  className="group flex items-start gap-3.5 rounded-xl border border-sandal/15 bg-navy-deep/60 p-4 transition-colors hover:border-orange-accent"
                >
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-orange-accent" />
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sandal/60">
                      Email
                    </p>
                    <p className="truncate text-sm font-medium text-sandal-cream group-hover:text-orange-accent transition-colors">
                      {profile.email}
                    </p>
                  </div>
                </a>

                {profile.phone && (
                  <a
                    href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                    className="group flex items-start gap-3.5 rounded-xl border border-sandal/15 bg-navy-deep/60 p-4 transition-colors hover:border-orange-accent"
                  >
                    <Phone className="mt-0.5 h-5 w-5 shrink-0 text-orange-accent" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sandal/60">
                        Mobile
                      </p>
                      <p className="text-sm font-medium text-sandal-cream group-hover:text-orange-accent transition-colors">
                        {profile.phone}
                      </p>
                    </div>
                  </a>
                )}

                <div className="flex items-start gap-3.5 rounded-xl border border-sandal/15 bg-navy-deep/60 p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-orange-accent" />
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sandal/60">
                      Location
                    </p>
                    <p className="text-sm font-medium text-sandal-cream">{profile.location}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-sandal/15 pt-6">
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-sandal/25 bg-navy-deep/60 px-4 py-2.5 text-sm font-medium text-sandal-cream transition-colors hover:border-orange-accent hover:text-orange-accent"
              >
                <Github className="h-4 w-4" />
                GitHub
              </a>
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-sandal/25 bg-navy-deep/60 px-4 py-2.5 text-sm font-medium text-sandal-cream transition-colors hover:border-orange-accent hover:text-orange-accent"
              >
                <Linkedin className="h-4 w-4" />
                LinkedIn
              </a>
            </div>
          </motion.div>

          {/* Contact Form */}
          <motion.form
            onSubmit={handleSubmit}
            onFocus={() => onFormFocus?.()}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ delay: 0.08 }}
            className="rounded-2xl border border-sandal-border bg-white p-7 shadow-editorial sm:p-8 lg:col-span-7"
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-navy/75"
                >
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your name"
                  className="w-full rounded-lg border border-sandal-border bg-sandal-cream/60 px-4 py-3 text-sm text-navy placeholder:text-navy/40 focus:border-orange-accent focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-accent/25"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-navy/75"
                >
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-sandal-border bg-sandal-cream/60 px-4 py-3 text-sm text-navy placeholder:text-navy/40 focus:border-orange-accent focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-accent/25"
                />
              </div>
            </div>

            <div className="mt-5">
              <label
                htmlFor="contact-subject"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-navy/75"
              >
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Opportunity, collaboration, or question"
                className="w-full rounded-lg border border-sandal-border bg-sandal-cream/60 px-4 py-3 text-sm text-navy placeholder:text-navy/40 focus:border-orange-accent focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-accent/25"
              />
            </div>

            <div className="mt-5">
              <label
                htmlFor="contact-message"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-navy/75"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                required
                minLength={10}
                maxLength={4000}
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell me about what you're building or how I can help..."
                className="w-full resize-y rounded-lg border border-sandal-border bg-sandal-cream/60 px-4 py-3 text-sm text-navy placeholder:text-navy/40 focus:border-orange-accent focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-accent/25"
              />
            </div>

            {status && (
              <div
                role="alert"
                className={`mt-5 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${
                  status.type === 'success'
                    ? 'border-navy/20 bg-sandal-light text-navy'
                    : 'border-red-300 bg-red-50 text-red-800'
                }`}
              >
                {status.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-orange-accent" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                )}
                <span>{status.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-accent px-6 py-3.5 text-sm font-semibold text-navy-deep shadow-orange-glow transition-all hover:bg-orange-hover disabled:opacity-60 sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending Message...
                </>
              ) : (
                <>
                  Send Message
                  <Send className="h-4 w-4" />
                </>
              )}
            </button>
          </motion.form>
        </div>
      </div>
    </section>
  );
}
