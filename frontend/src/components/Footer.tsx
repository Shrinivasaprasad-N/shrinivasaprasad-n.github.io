import { Github, Linkedin, Lock, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Profile } from '../types';
import { BrandLogo } from './BrandLogo';

const FOOTER_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'learning', label: 'Learning' },
  { id: 'resume', label: 'Resume' },
  { id: 'contact', label: 'Contact' },
];

export function Footer({ profile }: { profile: Profile }) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-sandal/15 bg-navy text-sandal-cream">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo monogram={profile.monogram} name={profile.fullName} light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-sandal/75">
              {profile.footerTagline}
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-sandal/20 text-sandal transition-colors hover:border-orange-accent hover:text-orange-accent"
              >
                <Github className="h-4 w-4" />
              </a>
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-sandal/20 text-sandal transition-colors hover:border-orange-accent hover:text-orange-accent"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href={`mailto:${profile.email}`}
                aria-label="Email"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-sandal/20 text-sandal transition-colors hover:border-orange-accent hover:text-orange-accent"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="md:col-span-7">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-accent">
              Navigation
            </p>
            <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2.5 sm:grid-cols-4">
              {FOOTER_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(link.id)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-sm text-sandal/75 transition-colors hover:text-orange-accent"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-sandal/15 pt-7 text-xs text-sandal/60 sm:flex-row">
          <p>
            © {year} {profile.fullName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span className="font-medium text-sandal/80">{profile.footerSignature}</span>
            <Link
              to="/admin"
              title="Private Admin Portal"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-sandal/15 text-sandal/40 transition-colors hover:border-orange-accent/50 hover:text-orange-accent"
              aria-label="Admin Portal"
            >
              <Lock className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
