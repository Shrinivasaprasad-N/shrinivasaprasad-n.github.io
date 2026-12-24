import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, GitFork, Github, Star } from 'lucide-react';
import { api, formatDate } from '../lib/api';
import type { GitHubData } from '../types';
import { SectionHeading } from './SectionHeading';

export function GitHubSection({ githubUrl }: { githubUrl: string }) {
  const [data, setData] = useState<GitHubData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    api
      .getGitHub()
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch(() => {
        if (mounted) {
          setData({
            available: false,
            profile: { login: 'Shrinivasaprasad-N', htmlUrl: githubUrl },
            repos: [],
          });
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [githubUrl]);

  const username = data?.profile.login || 'Shrinivasaprasad-N';

  return (
    <section id="github" className="relative bg-sandal/60 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeading
            index="06"
            eyebrow="Open Source & Code"
            title="GitHub Activity & Repositories."
            description="Live public profile and recently updated repositories fetched directly from the official GitHub API."
          />
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-sandal-cream transition-all hover:bg-navy-soft hover:-translate-y-0.5"
          >
            <Github className="h-4 w-4 text-orange-accent" />
            Explore GitHub Profile
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Profile Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            className="flex flex-col justify-between rounded-2xl bg-navy p-6 text-sandal-cream shadow-editorial lg:col-span-4"
          >
            <div>
              <div className="flex items-center gap-4">
                {data?.profile.avatarUrl ? (
                  <img
                    src={data.profile.avatarUrl}
                    alt={username}
                    className="h-14 w-14 rounded-full border-2 border-orange-accent object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-sandal/25 bg-navy-deep text-orange-accent">
                    <Github className="h-7 w-7" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold text-sandal-cream">
                    {data?.profile.name || username}
                  </p>
                  <p className="truncate font-mono text-xs text-sandal/70">@{username}</p>
                </div>
              </div>

              {data?.available && (
                <div className="mt-6 grid grid-cols-3 gap-2 rounded-xl border border-sandal/15 bg-navy-deep/65 p-4 text-center">
                  <div>
                    <p className="font-display text-xl font-bold text-orange-accent">
                      {data.profile.publicRepos ?? 0}
                    </p>
                    <p className="mt-0.5 text-[11px] text-sandal/70">Repos</p>
                  </div>
                  <div>
                    <p className="font-display text-xl font-bold text-sandal-cream">
                      {data.profile.followers ?? 0}
                    </p>
                    <p className="mt-0.5 text-[11px] text-sandal/70">Followers</p>
                  </div>
                  <div>
                    <p className="font-display text-xl font-bold text-sandal-cream">
                      {data.profile.following ?? 0}
                    </p>
                    <p className="mt-0.5 text-[11px] text-sandal/70">Following</p>
                  </div>
                </div>
              )}

              {!loading && !data?.available && (
                <p className="mt-5 text-sm leading-relaxed text-sandal/80">
                  GitHub live metrics are temporarily unavailable. Visit my profile directly to browse public repositories and ongoing work.
                </p>
              )}
            </div>

            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg border border-sandal/25 px-4 py-2.5 text-sm font-semibold text-sandal-cream transition-colors hover:border-orange-accent hover:text-orange-accent"
            >
              github.com/{username}
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </motion.div>

          {/* Public Repositories Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-xl border border-sandal-border bg-white/70 p-5"
                />
              ))
            ) : data?.available && data.repos.length > 0 ? (
              data.repos.map((repo) => (
                <a
                  key={repo.id}
                  href={repo.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-sandal-border bg-white p-5 transition-all hover:border-orange-accent hover:shadow-editorial"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate font-display text-base font-bold text-navy group-hover:text-orange-accent transition-colors">
                        {repo.name}
                      </h3>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-navy/40 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange-accent" />
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-navy/70">
                      {repo.description || 'Public repository on GitHub.'}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sandal/70 pt-3 font-mono text-[11px] text-navy/65">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-orange-accent" />
                      {repo.language || 'Code'}
                    </span>
                    <div className="flex items-center gap-3">
                      {repo.stargazersCount > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3" /> {repo.stargazersCount}
                        </span>
                      )}
                      {repo.forksCount > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <GitFork className="h-3 w-3" /> {repo.forksCount}
                        </span>
                      )}
                      <span>Updated {formatDate(repo.updatedAt)}</span>
                    </div>
                  </div>
                </a>
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-navy/25 bg-white p-10 text-center">
                <Github className="h-8 w-8 text-navy/50" />
                <p className="mt-3 font-display text-base font-bold text-navy">
                  Browse Repositories on GitHub
                </p>
                <p className="mt-1 max-w-md text-sm text-navy/70">
                  Live repository data could not be fetched right now. You can view all public repositories directly on GitHub.
                </p>
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-accent hover:underline"
                >
                  Open github.com/{username}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
