export function BrandLogo({
  monogram = 'SN.',
  name,
  light = true,
}: {
  monogram?: string;
  name?: string;
  light?: boolean;
}) {
  const clean = monogram.replace(/\.$/, '');
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative flex h-9 w-9 items-center justify-center rounded-lg border font-display text-sm font-bold tracking-tight ${
          light
            ? 'border-sandal/25 bg-navy-deep text-sandal'
            : 'border-navy/15 bg-navy text-sandal'
        }`}
      >
        {clean}
        <span className="absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-orange-accent" />
      </span>
      {name && (
        <span
          className={`font-display text-base font-semibold tracking-tight ${
            light ? 'text-sandal-cream' : 'text-navy'
          }`}
        >
          {name}
        </span>
      )}
    </span>
  );
}
