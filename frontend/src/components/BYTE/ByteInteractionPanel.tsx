import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  applyPronunciation,
  BYTE_SECTIONS,
  DEFAULT_PROJECT_EXPLANATIONS,
  DEFAULT_PRONUNCIATION_DICTIONARY,
  DEFAULT_SECTION_EXPLANATIONS,
  PROJECT_ACCESSORY_MAP,
  type ByteAnimationState,
  type ByteExpression,
  type ByteSectionId,
  type ExplanationDepth,
} from '../../config/byteConfig';
import { api } from '../../lib/api';
import type { ByteSettings, ByteTTSStatus } from '../../types';

interface ByteInteractionPanelProps {
  open: boolean;
  activeSection: ByteSectionId;
  activeProjectSlug: string | null;
  settings: ByteSettings;
  ttsMuted: boolean;
  onClose: () => void;
  onRequestAnimation: (state: ByteAnimationState, expression?: ByteExpression, durationMs?: number) => void;
  onSpeakingChange: (speaking: boolean, mouthOpenness: number) => void;
}

const DEPTH_OPTIONS: { key: ExplanationDepth; label: string }[] = [
  { key: 'overview', label: 'Quick Overview' },
  { key: 'detailed', label: 'Explain in Detail' },
  { key: 'technical', label: 'Technical' },
];

const QUICK_PROMPTS: Record<string, string[]> = {
  home: ['What projects has he built?', 'Where does he intern?'],
  about: ['What is his education?', 'Which systems interest him?'],
  experience: ['What is Turya Tech Solutions?', 'Which products did he work on?'],
  fancistore: ['Boutique vs Enterprise?', 'What was his role on FanciStore?'],
  datastow: ['What is DataStow?', 'Elevate Karnataka status?'],
  'raitha-rakshe': ['Is it on Google Play?', 'How does it differ from CropConnect?'],
  redflow: ['How does blood availability work?', 'What is the 50 km radius?'],
  cropconnect: ['How does bidding work?', 'Which database does it use?'],
  skills: ['What is his core stack?', 'Which databases does he use?'],
  learning: ['Which security tools is he studying?', 'Are these certifications?'],
  github: ['How is GitHub data loaded?', 'What does this section show?'],
  resume: ['Can I download the resume?', 'How is it kept up to date?'],
  philosophy: ['What is his philosophy?', 'What guides his work?'],
  contact: ['How can I reach him?', 'Where is he based?'],
};

function splitSentences(text: string): string[] {
  return text
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function pickBestIndianVoice(preferred?: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  if (preferred) {
    const exact = voices.find((v) => v.name === preferred);
    if (exact) return exact;
  }
  const enIn = voices.find((v) => v.lang.toLowerCase() === 'en-in' && /natural|neural|google|microsoft|prabhat|neerja/i.test(v.name));
  if (enIn) return enIn;
  const anyEnIn = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  if (anyEnIn) return anyEnIn;
  return voices.find((v) => v.lang.toLowerCase().startsWith('en') && /natural|google|microsoft/i.test(v.name)) || voices[0];
}

export function ByteInteractionPanel({
  open,
  activeSection,
  activeProjectSlug,
  settings,
  ttsMuted,
  onClose,
  onRequestAnimation,
  onSpeakingChange,
}: ByteInteractionPanelProps) {
  const [depth, setDepth] = useState<ExplanationDepth>('overview');
  const [shownText, setShownText] = useState<string | null>(null);
  const [shownTitle, setShownTitle] = useState<string>('');
  const [qaInput, setQaInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [volume, setVolume] = useState<number>(settings.voice?.volume ?? 0.9);
  const [activeSubtitle, setActiveSubtitle] = useState<string>('');
  const [ttsStatus, setTtsStatus] = useState<ByteTTSStatus | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const isProjectContext = activeSection === 'projects' && Boolean(activeProjectSlug);
  const contextKey = isProjectContext ? activeProjectSlug! : activeSection;
  const contextLabel = isProjectContext
    ? PROJECT_ACCESSORY_MAP[activeProjectSlug!]?.label || activeProjectSlug!
    : BYTE_SECTIONS[activeSection].label;

  const currentEntry = isProjectContext
    ? settings.explanations?.projects?.[activeProjectSlug!] ||
      DEFAULT_PROJECT_EXPLANATIONS[activeProjectSlug!]
    : settings.explanations?.sections?.[activeSection] ||
      DEFAULT_SECTION_EXPLANATIONS[activeSection];

  useEffect(() => {
    setVolume(settings.voice?.volume ?? 0.9);
  }, [settings.voice?.volume]);

  useEffect(() => {
    if (!open) return;
    api
      .getByteTTSStatus()
      .then(setTtsStatus)
      .catch(() => setTtsStatus(null));
  }, [open]);

  const stopSpeech = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (fallbackTimerRef.current) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechStatus('idle');
    setActiveSubtitle('');
    onSpeakingChange(false, 0);
  };

  useEffect(() => {
    stopSpeech();
    setShownText(null);
    setShownTitle('');
    setDepth('overview');
  }, [contextKey]);

  useEffect(() => {
    if (!open) stopSpeech();
  }, [open]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const handleExplain = (selectedDepth: ExplanationDepth) => {
    if (!currentEntry) return;
    stopSpeech();
    setDepth(selectedDepth);
    const body = currentEntry[selectedDepth] || currentEntry.overview;
    setShownTitle(
      `${currentEntry.title} · ${DEPTH_OPTIONS.find((d) => d.key === selectedDepth)?.label}`
    );
    setShownText(body);

    const anim: ByteAnimationState = isProjectContext
      ? PROJECT_ACCESSORY_MAP[activeProjectSlug!]?.explainState || 'pointing'
      : 'talking';
    onRequestAnimation('thinking', 'thinking', 420);
    window.setTimeout(() => {
      onRequestAnimation('talking', 'speaking', 3400);
      if (anim !== 'talking') {
        window.setTimeout(() => onRequestAnimation(anim, anim === 'thoughtful' ? 'sad' : 'confident', 3000), 1700);
      }
    }, 450);

    window.setTimeout(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 60);
  };

  const playBrowserFallback = (rawText: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechStatus('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const dict = settings.pronunciationDictionary || DEFAULT_PRONUNCIATION_DICTIONARY;
    const sentences = splitSentences(rawText);
    if (!sentences.length) return;

    let idx = 0;
    let phase = 0;

    const startLipPulse = () => {
      if (fallbackTimerRef.current) window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = window.setInterval(() => {
        phase += 0.65;
        const openness = Math.max(0.08, Math.abs(Math.sin(phase)) * 0.72);
        onSpeakingChange(true, openness);
      }, 85);
    };

    const speakNext = () => {
      if (idx >= sentences.length) {
        stopSpeech();
        onRequestAnimation('idle', 'happy', 1200);
        return;
      }
      const displaySentence = sentences[idx];
      setActiveSubtitle(displaySentence);
      const phonetic = applyPronunciation(displaySentence, dict);
      const utter = new SpeechSynthesisUtterance(phonetic);
      utter.rate = settings.voice?.rate ?? 0.96;
      utter.volume = volume;
      const v = pickBestIndianVoice(settings.voice?.preferredVoice);
      if (v) utter.voice = v;

      utter.onstart = () => {
        setSpeechStatus('playing');
        onRequestAnimation('talking', 'speaking', 8000);
        startLipPulse();
      };
      utter.onend = () => {
        if (fallbackTimerRef.current) window.clearInterval(fallbackTimerRef.current);
        onSpeakingChange(false, 0);
        idx += 1;
        window.setTimeout(speakNext, 260);
      };
      utter.onerror = () => stopSpeech();
      window.speechSynthesis.speak(utter);
    };

    speakNext();
  };

  const handleHearExplanation = async () => {
    if (!shownText || ttsMuted || settings.voice?.enabled === false) return;

    if (speechStatus === 'paused') {
      if (audioRef.current) {
        audioRef.current.play().catch(() => {});
      } else if ('speechSynthesis' in window) {
        window.speechSynthesis.resume();
      }
      setSpeechStatus('playing');
      onSpeakingChange(true, 0.35);
      return;
    }

    stopSpeech();
    setSpeechStatus('loading');
    setActiveSubtitle(splitSentences(shownText)[0] || '');

    // 1. Prefer server-side neural TTS when configured (Azure / ElevenLabs / Google)
    if (ttsStatus?.configured) {
      try {
        const res = await api.synthesizeByteTTS(shownText);
        if (res.audioBase64) {
          const binary = atob(res.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const blob = new Blob([bytes], { type: res.mimeType || 'audio/mpeg' });
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audio.volume = volume;
          audioRef.current = audio;

          // Real-time audio amplitude lip-sync using Web Audio AnalyserNode
          try {
            const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new AC();
            audioCtxRef.current = ctx;
            const src = ctx.createMediaElementSource(audio);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            src.connect(analyser);
            analyser.connect(ctx.destination);
            const dataArr = new Uint8Array(analyser.frequencyBinCount);

            const tick = () => {
              analyser.getByteFrequencyData(dataArr);
              let sum = 0;
              for (let i = 2; i < 28; i++) sum += dataArr[i];
              const avg = sum / 26 / 255;
              onSpeakingChange(true, Math.min(1, avg * 2.1));
              rafRef.current = requestAnimationFrame(tick);
            };
            audio.onplay = () => {
              setSpeechStatus('playing');
              onRequestAnimation('talking', 'speaking', 15000);
              rafRef.current = requestAnimationFrame(tick);
            };
          } catch {
            audio.onplay = () => {
              setSpeechStatus('playing');
              onRequestAnimation('talking', 'speaking', 15000);
              onSpeakingChange(true, 0.45);
            };
          }

          audio.onended = () => {
            URL.revokeObjectURL(url);
            stopSpeech();
            onRequestAnimation('idle', 'happy', 1000);
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            playBrowserFallback(shownText);
          };
          await audio.play();
          return;
        }
      } catch {
        // Fallback transparently to browser voice if cloud call fails
      }
    }

    // 2. Clearly labeled browser fallback with pronunciation dictionary & sentence pauses
    playBrowserFallback(shownText);
  };

  const handlePauseSpeech = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    } else if ('speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
    if (fallbackTimerRef.current) window.clearInterval(fallbackTimerRef.current);
    setSpeechStatus('paused');
    onSpeakingChange(false, 0);
  };

  const handleAskText = async (rawQ: string) => {
    const q = rawQ.trim();
    if (!q || asking) return;
    stopSpeech();
    setAsking(true);
    onRequestAnimation('thinking', 'thinking', 2400);
    try {
      const res = await api.askByte({
        question: q,
        activeSection,
        activeProject: isProjectContext ? activeProjectSlug : null,
      });
      setShownTitle(`Q: ${q}`);
      setShownText(res.answer);
      setQaInput('');
      onRequestAnimation('talking', 'speaking', 3400);
      if (res.animation && res.animation !== 'talking') {
        window.setTimeout(
          () => onRequestAnimation(res.animation as ByteAnimationState, 'confident', 2600),
          1500
        );
      }
    } catch {
      setShownTitle('BYTE');
      setShownText('Unable to reach the Q&A endpoint right now. Try the explanation buttons above!');
    } finally {
      setAsking(false);
    }
  };

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    await handleAskText(qaInput);
  };

  const promptChips = QUICK_PROMPTS[contextKey] || QUICK_PROMPTS.home;

  const voiceEnabled = settings.voice?.enabled !== false && !ttsMuted;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          data-byte-panel="true"
          aria-label="BYTE Interactive Companion"
          initial={{ opacity: 0, y: 14, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.95 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto flex max-h-[min(540px,calc(100vh-190px))] w-[min(348px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-sandal/25 bg-navy text-sandal-cream shadow-editorial-lg"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-sandal/15 bg-navy-deep/85 px-4 py-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-orange-accent">
                <Sparkles className="h-3 w-3" />
                Viewing: {contextLabel}
              </p>
              <p className="mt-0.5 font-display text-sm font-bold text-sandal-cream">
                Hi! What would you like to explore?
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close BYTE panel"
              className="rounded-lg p-1 text-sandal/65 transition-colors hover:bg-navy-soft hover:text-sandal-cream"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            <div className="grid grid-cols-3 gap-1.5">
              {DEPTH_OPTIONS.map((opt) => {
                const active = shownText !== null && depth === opt.key && shownTitle.includes(opt.label);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleExplain(opt.key)}
                    className={`rounded-lg border px-2 py-2 text-[11px] font-semibold leading-tight transition-all ${
                      active
                        ? 'border-orange-accent bg-orange-accent text-navy-deep'
                        : 'border-sandal/20 bg-navy-deep/65 text-sandal-cream hover:border-orange-accent hover:text-orange-accent'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Smart Context-Aware Quick Question Chips */}
            {!shownText && promptChips.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {promptChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleAskText(chip)}
                    className="rounded-full border border-sandal/20 bg-navy-deep/70 px-2.5 py-1 text-[10px] font-medium text-sandal/85 transition-colors hover:border-orange-accent hover:text-orange-accent"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {shownText && (
              <div className="rounded-xl border border-navy/10 bg-sandal px-3.5 py-3 text-navy shadow-inner">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-accent">
                    {shownTitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      setShownText(null);
                    }}
                    aria-label="Close explanation"
                    className="rounded p-0.5 text-navy/55 hover:bg-navy/10 hover:text-navy"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Live subtitle highlight when speaking */}
                {activeSubtitle && (
                  <p className="mt-2 rounded-md border-l-2 border-orange-accent bg-navy/10 px-2.5 py-1.5 text-[11px] font-semibold text-navy">
                    &ldquo;{activeSubtitle}&rdquo;
                  </p>
                )}

                <div className="mt-2 space-y-2 text-xs leading-relaxed text-navy/90 whitespace-pre-line">
                  {shownText}
                </div>

                {voiceEnabled && (
                  <div className="mt-3 space-y-2 border-t border-navy/10 pt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {speechStatus === 'playing' ? (
                        <button
                          type="button"
                          onClick={handlePauseSpeech}
                          className="inline-flex items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-[11px] font-semibold text-sandal-cream hover:bg-navy-soft"
                        >
                          <Pause className="h-3 w-3 text-orange-accent" />
                          Pause
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={speechStatus === 'loading'}
                          onClick={handleHearExplanation}
                          className="inline-flex items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-[11px] font-semibold text-sandal-cream hover:bg-navy-soft disabled:opacity-60"
                        >
                          {speechStatus === 'loading' ? (
                            <Loader2 className="h-3 w-3 animate-spin text-orange-accent" />
                          ) : speechStatus === 'paused' ? (
                            <Play className="h-3 w-3 text-orange-accent" />
                          ) : (
                            <Volume2 className="h-3 w-3 text-orange-accent" />
                          )}
                          {speechStatus === 'paused' ? 'Resume' : 'Hear Explanation'}
                        </button>
                      )}

                      {speechStatus !== 'idle' && (
                        <button
                          type="button"
                          onClick={stopSpeech}
                          className="inline-flex items-center gap-1 rounded-md border border-navy/20 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-navy"
                        >
                          <Square className="h-3 w-3" />
                          Stop
                        </button>
                      )}

                      {speechStatus === 'idle' && (
                        <button
                          type="button"
                          onClick={handleHearExplanation}
                          title="Replay explanation"
                          className="inline-flex items-center gap-1 rounded-md border border-navy/15 px-2 py-1 text-[11px] font-medium text-navy/80 hover:bg-white/60"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Replay
                        </button>
                      )}

                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={volume}
                        aria-label="Voice volume"
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setVolume(v);
                          if (audioRef.current) audioRef.current.volume = v;
                        }}
                        className="ml-auto w-16 accent-orange-accent"
                      />
                    </div>

                    {ttsStatus && (
                      <p className="font-mono text-[9px] text-navy/55">
                        {ttsStatus.configured
                          ? `Voice: ${ttsStatus.activeProvider} neural TTS`
                          : import.meta.env.VITE_STATIC_MODE === 'true'
                            ? 'Voice: browser speech with pronunciation tuning'
                            : 'Voice: browser fallback (configure Azure/ElevenLabs/Google in backend/.env for neural en-IN voice)'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Grounded Q&A Input */}
          <form
            onSubmit={handleAsk}
            className="flex items-center gap-2 border-t border-sandal/15 bg-navy-deep/85 px-3 py-2.5"
          >
            <input
              type="text"
              value={qaInput}
              onChange={(e) => setQaInput(e.target.value)}
              placeholder={`Ask about ${contextLabel}...`}
              aria-label="Ask BYTE a question"
              className="min-w-0 flex-1 rounded-lg border border-sandal/20 bg-navy px-3 py-2 text-xs text-sandal-cream placeholder:text-sandal/45 focus:border-orange-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={asking || !qaInput.trim()}
              aria-label="Send question to BYTE"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-accent text-navy-deep transition-colors hover:bg-orange-hover disabled:opacity-50"
            >
              {asking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
