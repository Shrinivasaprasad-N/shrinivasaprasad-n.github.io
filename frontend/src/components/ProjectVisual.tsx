import {
  Activity,
  ArrowRight,
  Database,
  Droplets,
  Gavel,
  Globe,
  HardDrive,
  Layers,
  MapPin,
  ShoppingBag,
  Smartphone,
  Sprout,
  Store,
  Workflow,
} from 'lucide-react';
import type { Project } from '../types';

export function ProjectVisual({ project }: { project: Project }) {
  // If user uploaded an actual screenshot via Admin, always display it first
  if (project.screenshotUrl) {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-xl border border-navy/10 bg-navy-deep">
        <img
          src={project.screenshotUrl}
          alt={`${project.title} screenshot`}
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
        />
      </div>
    );
  }

  switch (project.visualTheme) {
    case 'fancistore':
      return (
        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl bg-navy p-5 text-sandal-cream sm:p-6">
          <div className="flex items-center justify-between border-b border-sandal/15 pb-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-accent" />
              <span className="font-mono text-[11px] text-sandal/80">fancistore.in</span>
            </div>
            <span className="rounded-full bg-orange-accent/20 px-2.5 py-0.5 font-mono text-[10px] font-medium text-orange-accent">
              SaaS Ecosystem
            </span>
          </div>

          <div className="my-5 grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-xl border border-sandal/20 bg-navy-deep/80 p-3.5 transition-transform duration-300 group-hover:-translate-y-1">
              <ShoppingBag className="h-5 w-5 text-orange-accent" />
              <p className="mt-3 font-display text-xs font-bold text-sandal-cream">Boutique</p>
              <p className="mt-0.5 text-[10px] leading-snug text-sandal/65">Consumer App</p>
            </div>
            <div className="rounded-xl border border-orange-accent/45 bg-sandal p-3.5 text-navy shadow-md transition-transform duration-300 group-hover:-translate-y-1.5">
              <Store className="h-5 w-5 text-navy" />
              <p className="mt-3 font-display text-xs font-bold">Enterprise</p>
              <p className="mt-0.5 text-[10px] leading-snug text-navy/70">Store Console</p>
            </div>
            <div className="rounded-xl border border-sandal/20 bg-navy-deep/80 p-3.5 transition-transform duration-300 group-hover:-translate-y-1">
              <Globe className="h-5 w-5 text-orange-accent" />
              <p className="mt-3 font-display text-xs font-bold text-sandal-cream">Storefront</p>
              <p className="mt-0.5 text-[10px] leading-snug text-sandal/65">Web Platform</p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-sandal/15 bg-navy-deep/60 px-3.5 py-2.5 text-[11px] text-sandal/80">
            <span>Offline Retailers</span>
            <ArrowRight className="h-3.5 w-3.5 text-orange-accent" />
            <span className="font-semibold text-sandal-cream">Online Commerce</span>
          </div>
        </div>
      );

    case 'datastow':
      return (
        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl bg-navy-deep p-5 text-sandal-cream sm:p-6">
          <div className="pointer-events-none absolute inset-0 bg-navy-grid opacity-55" />
          <div className="relative flex items-center justify-between border-b border-sandal/15 pb-3">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-sandal/75">
              Data Architecture
            </span>
            <span className="rounded-full border border-orange-accent/40 bg-orange-accent/15 px-2.5 py-0.5 font-mono text-[10px] text-orange-accent">
              getdatastow.com
            </span>
          </div>

          <div className="relative my-5 space-y-3">
            <div className="grid grid-cols-3 items-center gap-2">
              {[
                { icon: HardDrive, label: 'Ingest' },
                { icon: Database, label: 'Organize' },
                { icon: Activity, label: 'Analyze' },
              ].map((node, i) => (
                <div key={node.label} className="relative flex flex-col items-center">
                  <div className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-sandal/20 bg-navy px-2 text-xs font-medium text-sandal-cream">
                    <node.icon className="h-4 w-4 text-orange-accent" />
                    <span className="hidden sm:inline">{node.label}</span>
                  </div>
                  {i < 2 && (
                    <ArrowRight className="absolute -right-2.5 top-1/2 z-10 hidden h-3.5 w-3.5 -translate-y-1/2 text-orange-accent sm:block" />
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-sandal/15 bg-navy/85 p-3">
              <div className="flex items-center justify-between text-[11px] text-sandal/70">
                <span className="inline-flex items-center gap-1.5">
                  <Workflow className="h-3.5 w-3.5 text-orange-accent" />
                  Enterprise Data Pipelines
                </span>
                <span className="font-mono text-[10px] text-sandal/60">Structured · Indexed</span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                <div className="h-2 rounded-full bg-orange-accent" />
                <div className="h-2 rounded-full bg-sandal/70" />
                <div className="h-2 rounded-full bg-sandal/40" />
                <div className="h-2 rounded-full bg-sandal/25" />
              </div>
            </div>
          </div>

          <div className="relative flex items-center justify-between rounded-lg bg-sandal/10 px-3.5 py-2 text-[11px]">
            <span className="text-sandal/75">Elevate Karnataka</span>
            <span className="font-mono font-medium text-orange-accent">Final Round</span>
          </div>
        </div>
      );

    case 'raitha-rakshe':
      return (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-sandal-light p-6">
          <div className="pointer-events-none absolute inset-0 bg-sandal-dots opacity-50" />
          <div className="relative flex w-full max-w-[280px] items-center justify-center gap-4">
            {/* Minimal phone mockup */}
            <div className="w-[185px] rounded-[1.75rem] border-[5px] border-navy bg-navy-deep p-2 shadow-editorial-lg transition-transform duration-500 group-hover:-translate-y-1">
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-sandal/30" />
              <div className="rounded-[1.1rem] bg-sandal-cream p-3 text-navy">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-navy text-orange-accent">
                    <Sprout className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-navy/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-navy">
                    AgriTech
                  </span>
                </div>
                <p className="mt-2.5 font-display text-sm font-bold leading-tight">
                  Raitha Rakshe
                </p>
                <p className="mt-0.5 text-[10px] text-navy/65">Unified Farmer Platform</p>
                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  {['Services', 'Resources', 'Support', 'Updates'].map((tile) => (
                    <div
                      key={tile}
                      className="rounded-md border border-sandal-border bg-white px-2 py-2 text-center text-[10px] font-semibold text-navy"
                    >
                      {tile}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-navy px-2 py-1.5 text-[10px] font-semibold text-sandal-cream">
                  <Smartphone className="h-3 w-3 text-orange-accent" />
                  Google Play
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    case 'redflow':
      // Preserves RedFlow's own Red / White / Black visual identity inside the preview container
      return (
        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border border-neutral-200 bg-white p-5 text-neutral-900 sm:p-6">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 text-white">
                <Droplets className="h-4 w-4" />
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-none text-neutral-950">
                  RedFlow
                </p>
                <p className="mt-0.5 text-[10px] text-neutral-500">Inventory &amp; Stock Sync</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-950 px-2.5 py-1 font-mono text-[10px] text-white">
              <MapPin className="h-3 w-3 text-red-500" />
              50 km radius
            </span>
          </div>

          <div className="my-4 space-y-2.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
              Availability Classification Rules
            </p>
            <div className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-xs font-semibold text-neutral-900">
                <span className="h-2.5 w-2.5 rounded-full bg-neutral-900" />
                Available
              </span>
              <span className="font-mono text-xs font-semibold text-neutral-800">10+ units</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-xs font-semibold text-red-700">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                Limited
              </span>
              <span className="font-mono text-xs font-semibold text-red-700">1–9 units</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-xs font-semibold text-neutral-500">
                <span className="h-2.5 w-2.5 rounded-full bg-red-700/30 ring-1 ring-red-700" />
                Out of Stock
              </span>
              <span className="font-mono text-xs font-semibold text-neutral-500">0 units</span>
            </div>
          </div>

          <div className="rounded-lg bg-red-600 px-3.5 py-2 text-center text-[11px] font-medium text-white">
            &ldquo;Connecting Blood. Saving Lives.&rdquo;
          </div>
        </div>
      );

    case 'cropconnect':
      return (
        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl bg-navy p-5 text-sandal-cream sm:p-6">
          <div className="flex items-center justify-between border-b border-sandal/15 pb-3">
            <div className="flex items-center gap-2">
              <Gavel className="h-4 w-4 text-orange-accent" />
              <span className="font-mono text-[11px] text-sandal/85">Marketplace &amp; Bidding</span>
            </div>
            <span className="rounded-full bg-sandal/15 px-2.5 py-0.5 font-mono text-[10px] text-sandal">
              Flask · MongoDB
            </span>
          </div>

          <div className="my-5 space-y-2.5">
            {[
              { step: '01', label: 'Farmer Workflow', desc: 'List agricultural produce' },
              { step: '02', label: 'Open Auction', desc: 'Structured bidding workflow' },
              { step: '03', label: 'Buyer Workflow', desc: 'Direct marketplace connection' },
            ].map((item) => (
              <div
                key={item.step}
                className="flex items-center gap-3 rounded-lg border border-sandal/15 bg-navy-deep/75 px-3.5 py-2.5"
              >
                <span className="font-mono text-xs font-bold text-orange-accent">{item.step}</span>
                <div>
                  <p className="font-display text-xs font-bold text-sandal-cream">{item.label}</p>
                  <p className="text-[11px] text-sandal/65">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-lg border border-orange-accent/35 bg-orange-accent/15 px-3.5 py-2 text-[11px]">
            <span className="text-sandal-cream">Certified College Project</span>
            <Layers className="h-3.5 w-3.5 text-orange-accent" />
          </div>
        </div>
      );

    default:
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-navy p-8 text-center text-sandal-cream">
          <Layers className="h-10 w-10 text-orange-accent" />
          <p className="mt-4 font-display text-xl font-bold">{project.title}</p>
          <p className="mt-1 text-xs text-sandal/70">{project.category}</p>
        </div>
      );
  }
}
