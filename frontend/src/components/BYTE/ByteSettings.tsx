import { Eye, EyeOff, Pause, Play, Volume2, VolumeX } from 'lucide-react';

export function ByteSettings({
  hidden,
  ttsMuted,
  motionPaused,
  onToggleHidden,
  onToggleMute,
  onToggleMotion,
}: {
  hidden: boolean;
  ttsMuted: boolean;
  motionPaused: boolean;
  onToggleHidden: () => void;
  onToggleMute: () => void;
  onToggleMotion: () => void;
}) {
  return (
    <div
      data-byte-ui="true"
      className="pointer-events-auto fixed bottom-4 left-4 z-40 flex items-center gap-1 rounded-full border border-sandal/25 bg-navy/90 p-1 text-sandal-cream shadow-lg backdrop-blur-md"
      role="region"
      aria-label="BYTE mascot controls"
    >
      <button
        type="button"
        onClick={onToggleHidden}
        aria-label={hidden ? 'Show BYTE mascot' : 'Hide BYTE mascot'}
        title={hidden ? 'Show BYTE' : 'Hide BYTE'}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
          hidden
            ? 'bg-orange-accent text-navy-deep'
            : 'text-sandal hover:bg-navy-soft hover:text-sandal-cream'
        }`}
      >
        {hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
        <span className="hidden sm:inline">{hidden ? 'Show BYTE' : 'Hide BYTE'}</span>
      </button>

      {!hidden && (
        <>
          <button
            type="button"
            onClick={onToggleMotion}
            aria-label={motionPaused ? 'Resume BYTE animations' : 'Pause BYTE animations'}
            title={motionPaused ? 'Motion: Paused (click to animate)' : 'Motion: Active (click to pause)'}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
              motionPaused ? 'text-sandal/45 hover:bg-navy-soft' : 'text-orange-accent hover:bg-navy-soft'
            }`}
          >
            {motionPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={ttsMuted ? 'Unmute BYTE voice explanations' : 'Mute BYTE voice explanations'}
            title={ttsMuted ? 'Voice: Muted' : 'Voice: Enabled (on click only)'}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
              ttsMuted ? 'text-sandal/45 hover:bg-navy-soft' : 'text-orange-accent hover:bg-navy-soft'
            }`}
          >
            {ttsMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </>
      )}
    </div>
  );
}
