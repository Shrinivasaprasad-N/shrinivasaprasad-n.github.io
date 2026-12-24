import { useEffect, useState, type FormEvent } from 'react';
import { Bird, Loader2, Plus, RotateCcw, Save, Trash2, Volume2 } from 'lucide-react';
import {
  applyPronunciation,
  DEFAULT_BYTE_SETTINGS,
  DEFAULT_PROJECT_EXPLANATIONS,
  DEFAULT_PRONUNCIATION_DICTIONARY,
  DEFAULT_SECTION_EXPLANATIONS,
} from '../../config/byteConfig';
import { api } from '../../lib/api';
import type { ByteAnimationToggles, ByteSettings, ByteTTSStatus, PronunciationEntry } from '../../types';

const PROJECT_LIST = [
  { slug: 'fancistore', name: 'FanciStore', accessory: 'Shopping bag prop' },
  { slug: 'datastow', name: 'DataStow', accessory: 'Data analytics laptop prop' },
  { slug: 'raitha-rakshe', name: 'Raitha Rakshe', accessory: 'Green plant sprout prop' },
  { slug: 'redflow', name: 'RedFlow', accessory: 'Minimal healthcare badge' },
  { slug: 'cropconnect', name: 'CropConnect', accessory: 'Agricultural basket prop' },
];

const ANIMATION_KEYS: { key: keyof ByteAnimationToggles; label: string }[] = [
  { key: 'idle', label: 'Idle (Breathing & Blinking)' },
  { key: 'walking', label: 'Walking (Small Hops)' },
  { key: 'flying', label: 'Flying (Wing Flap)' },
  { key: 'landing', label: 'Landing (Squash & Recovery)' },
  { key: 'thinking', label: 'Thinking (Head Tilt & Brow Raise)' },
  { key: 'talking', label: 'Talking (Beak & Gestures)' },
  { key: 'pointing', label: 'Pointing (Wing & Gaze)' },
  { key: 'waving', label: 'Waving (Greeting)' },
  { key: 'coding', label: 'Coding (Typing on Laptop)' },
  { key: 'reading', label: 'Reading (Turning Book Pages)' },
  { key: 'celebrating', label: 'Celebrating (Jump & Open Wings)' },
  { key: 'thoughtful', label: 'Thoughtful (Gentle Expression)' },
  { key: 'sleeping', label: 'Sleeping (Closed Eyes Idle)' },
];

const SECTION_KEYS = Object.keys(DEFAULT_SECTION_EXPLANATIONS);

type SubTab = 'general' | 'animations' | 'voice' | 'sections' | 'projects';

export function ByteSettingsTab({
  notify,
}: {
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [settings, setSettings] = useState<ByteSettings>(DEFAULT_BYTE_SETTINGS);
  const [subTab, setSubTab] = useState<SubTab>('general');
  const [voices, setVoices] = useState<string[]>([]);
  const [ttsStatus, setTtsStatus] = useState<ByteTTSStatus | null>(null);
  const [testPhrase, setTestPhrase] = useState(
    "Hi, I'm BYTE. Let me introduce you to Shrinivasaprasad Naduvinamani. FanciStore, DataStow, Raitha Rakshe, RedFlow, and CropConnect!"
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.getByteSettings(), api.getByteTTSStatus()])
      .then(([res, ts]) => {
        setSettings(res.byteSettings);
        setTtsStatus(ts);
      })
      .catch((err) =>
        notify('error', err instanceof Error ? err.message : 'Unable to load BYTE settings.')
      )
      .finally(() => setLoading(false));

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        const list = window.speechSynthesis
          .getVoices()
          .filter((v) => v.lang.toLowerCase().startsWith('en'))
          .map((v) => v.name);
        setVoices(Array.from(new Set(list)));
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [notify]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateByteSettings(settings);
      setSettings(res.byteSettings);
      notify('success', res.message);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save BYTE settings.');
    } finally {
      setSaving(false);
    }
  };

  const updateExplanation = (
    group: 'sections' | 'projects',
    key: string,
    field: 'overview' | 'detailed' | 'technical',
    value: string
  ) => {
    setSettings((prev) => {
      const curGroup = prev.explanations?.[group] || {};
      const defaults =
        group === 'projects'
          ? DEFAULT_PROJECT_EXPLANATIONS[key]
          : DEFAULT_SECTION_EXPLANATIONS[key as keyof typeof DEFAULT_SECTION_EXPLANATIONS];
      const existing = curGroup[key] || defaults || { title: key, overview: '', detailed: '', technical: '' };
      return {
        ...prev,
        explanations: {
          sections: prev.explanations?.sections || { ...DEFAULT_SECTION_EXPLANATIONS },
          projects: prev.explanations?.projects || { ...DEFAULT_PROJECT_EXPLANATIONS },
          [group]: {
            ...curGroup,
            [key]: { ...existing, [field]: value },
          },
        },
      };
    });
  };

  if (loading) return <p className="text-sm text-navy/60">Loading BYTE Mascot Settings...</p>;

  const anims = settings.animations || DEFAULT_BYTE_SETTINGS.animations!;
  const voice = settings.voice || DEFAULT_BYTE_SETTINGS.voice!;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-navy">
            <Bird className="h-5 w-5 text-orange-accent" />
            BYTE Mascot Settings
          </h2>
          <p className="text-sm text-navy/65">
            Configure BYTE&apos;s character scale, 13 animation states, voice/TTS preferences, and all 3-tier explanations.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSettings(DEFAULT_BYTE_SETTINGS)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy/20 bg-white px-4 py-2 text-xs font-semibold text-navy hover:border-orange-accent"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-accent px-5 py-2 text-sm font-semibold text-navy-deep hover:bg-orange-hover disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save BYTE Settings
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'general', label: 'General & Scale' },
            { key: 'animations', label: 'Animations & Props' },
            { key: 'voice', label: 'Voice / TTS' },
            { key: 'sections', label: 'Section Explanations' },
            { key: 'projects', label: 'Project Explanations' },
          ] as { key: SubTab; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSubTab(t.key)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              subTab === t.key
                ? 'border-navy bg-navy text-sandal-cream'
                : 'border-sandal-border bg-white text-navy hover:border-orange-accent'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'general' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-sandal-border bg-white p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-navy">Character Behaviour</h3>
            {[
              { key: 'enabled' as const, label: 'Enable BYTE Mascot' },
              { key: 'interactiveMode' as const, label: 'Enable Click Interactive Panel' },
              { key: 'sectionAnimations' as const, label: 'Enable Section-Aware Posture & Props' },
              { key: 'enableIdle' as const, label: 'Enable Idle & Resting Behaviour' },
              { key: 'enableProjectAnimations' as const, label: 'Enable Project-Specific Reactions' },
              { key: 'enableMobileAnimations' as const, label: 'Enable Mobile Animations' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-3 text-sm text-navy">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[item.key])}
                  onChange={() => setSettings((p) => ({ ...p, [item.key]: !p[item.key] }))}
                  className="h-4 w-4 accent-orange-accent"
                />
              </label>
            ))}
          </div>

          <div className="rounded-2xl border border-sandal-border bg-white p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-navy">Movement, Awareness &amp; Scale</h3>
            <div>
              <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
                Movement Behaviour
              </label>
              <select
                value={settings.movementMode || 'flight'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    movementMode: e.target.value as 'flight' | 'corner' | 'static',
                  })
                }
                className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy"
              >
                <option value="flight">Full Bézier Flight &amp; Hopping Across Sections</option>
                <option value="corner">Subtle Bottom-Right Corner Anchor</option>
                <option value="static">Minimal Static Position</option>
              </select>
            </div>

            <label className="flex items-center justify-between gap-3 text-sm text-navy">
              <span>Enable Subtle Cursor Eye &amp; Head Tracking</span>
              <input
                type="checkbox"
                checked={settings.cursorAwareness !== false}
                onChange={() =>
                  setSettings({ ...settings, cursorAwareness: settings.cursorAwareness === false })
                }
                className="h-4 w-4 accent-orange-accent"
              />
            </label>

            <div>
              <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
                Character Scale ({settings.characterScale.toFixed(2)}×)
              </label>
              <input
                type="range"
                min={0.7}
                max={1.3}
                step={0.05}
                value={settings.characterScale}
                onChange={(e) => setSettings({ ...settings, characterScale: Number(e.target.value) })}
                className="w-full accent-orange-accent"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
                Idle Variation Frequency ({(settings.idleFrequency ?? 1.0).toFixed(2)}×)
              </label>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.1}
                value={settings.idleFrequency ?? 1.0}
                onChange={(e) => setSettings({ ...settings, idleFrequency: Number(e.target.value) })}
                className="w-full accent-orange-accent"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
                Contact Form Success Message
              </label>
              <input
                type="text"
                value={settings.messages.contactSuccess}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    messages: { ...settings.messages, contactSuccess: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy"
              />
            </div>
          </div>
        </div>
      )}

      {subTab === 'animations' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-sandal-border bg-white p-6">
            <h3 className="font-display text-base font-bold text-navy">Animation States (13)</h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ANIMATION_KEYS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-sandal-border bg-sandal-cream/40 px-3.5 py-2.5 text-xs font-medium text-navy"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={anims[item.key] !== false}
                    onChange={() =>
                      setSettings((prev) => ({
                        ...prev,
                        animations: {
                          ...anims,
                          [item.key]: anims[item.key] === false,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-orange-accent"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-sandal-border bg-white p-6">
            <h3 className="font-display text-base font-bold text-navy">Project Accessories</h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PROJECT_LIST.map((p) => (
                <label
                  key={p.slug}
                  className="flex items-start justify-between gap-3 rounded-xl border border-sandal-border bg-sandal-cream/40 p-3.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-navy">{p.name}</p>
                    <p className="text-xs text-navy/65">{p.accessory}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.accessories[p.slug] !== false}
                    onChange={() =>
                      setSettings((prev) => ({
                        ...prev,
                        accessories: {
                          ...prev.accessories,
                          [p.slug]: prev.accessories[p.slug] === false,
                        },
                      }))
                    }
                    className="mt-1 h-4 w-4 accent-orange-accent"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'voice' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-sandal-border bg-white p-6 space-y-5">
            <div>
              <h3 className="font-display text-base font-bold text-navy">Neural Voice &amp; TTS Settings</h3>
              <p className="text-sm text-navy/65">
                Voice playback is strictly user-triggered via &ldquo;Hear Explanation&rdquo; — it never autoplays.
              </p>
            </div>

            {ttsStatus && (
              <div
                className={`rounded-xl border p-4 text-xs leading-relaxed ${
                  ttsStatus.configured
                    ? 'border-navy/20 bg-navy text-sandal-cream'
                    : 'border-orange-accent/50 bg-orange-soft/50 text-navy'
                }`}
              >
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-orange-accent">
                  Active Voice Provider: {ttsStatus.activeProvider}
                </p>
                <p className="mt-1">{ttsStatus.note}</p>
              </div>
            )}

            <label className="flex items-center justify-between gap-3 rounded-xl border border-sandal-border bg-sandal-cream/40 p-4 text-sm font-medium text-navy">
              <span>Enable &ldquo;Hear Explanation&rdquo; button</span>
              <input
                type="checkbox"
                checked={voice.enabled}
                onChange={() =>
                  setSettings({ ...settings, voice: { ...voice, enabled: !voice.enabled } })
                }
                className="h-4 w-4 accent-orange-accent"
              />
            </label>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
                  Speaking Speed ({voice.rate.toFixed(2)}×)
                </label>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.05}
                  value={voice.rate}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      voice: { ...voice, rate: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-orange-accent"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
                  Default Volume ({Math.round((voice.volume ?? 0.9) * 100)}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={voice.volume ?? 0.9}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      voice: { ...voice, volume: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-orange-accent"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-navy/70">
                  Preferred Voice
                </label>
                <select
                  value={voice.preferredVoice}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      voice: { ...voice, preferredVoice: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-sm text-navy"
                >
                  <option value="">Auto (Prefer en-IN Neural)</option>
                  {voices.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pronunciation Tester */}
            <div className="rounded-xl border border-sandal-border bg-sandal-cream/50 p-4 space-y-2.5">
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-navy/70">
                Preview / Test Pronunciation Phrase
              </label>
              <input
                type="text"
                value={testPhrase}
                onChange={(e) => setTestPhrase(e.target.value)}
                className="w-full rounded-lg border border-sandal-border bg-white px-3 py-2 text-xs text-navy"
              />
              <button
                type="button"
                onClick={() => {
                  const dict = settings.pronunciationDictionary || DEFAULT_PRONUNCIATION_DICTIONARY;
                  const phonetic = applyPronunciation(testPhrase, dict);
                  if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    const u = new SpeechSynthesisUtterance(phonetic);
                    u.rate = voice.rate;
                    u.volume = voice.volume ?? 0.9;
                    window.speechSynthesis.speak(u);
                  }
                  notify('success', `Testing phrase: "${phonetic}"`);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-semibold text-sandal-cream hover:bg-navy-soft"
              >
                <Volume2 className="h-3.5 w-3.5 text-orange-accent" />
                Test Pronunciation
              </button>
            </div>
          </div>

          {/* Editable Pronunciation Dictionary */}
          <div className="rounded-2xl border border-sandal-border bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-navy">Pronunciation Dictionary</h3>
                <p className="text-xs text-navy/65">
                  Customize phonetic spellings (and optional IPA for Azure/Google SSML) for your name, projects, and technical terms.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    pronunciationDictionary: [
                      ...(prev.pronunciationDictionary || DEFAULT_PRONUNCIATION_DICTIONARY),
                      { term: '', pronunciation: '', ipa: '', note: '' },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-sandal-cream"
              >
                <Plus className="h-3.5 w-3.5" /> Add Word
              </button>
            </div>

            <div className="space-y-2">
              {(settings.pronunciationDictionary || DEFAULT_PRONUNCIATION_DICTIONARY).map(
                (entry: PronunciationEntry, idx: number) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-sandal-border bg-sandal-cream/40 p-2.5 sm:grid-cols-12"
                  >
                    <input
                      value={entry.term}
                      placeholder="Term (e.g. Raitha Rakshe)"
                      onChange={(e) => {
                        const list = [...(settings.pronunciationDictionary || DEFAULT_PRONUNCIATION_DICTIONARY)];
                        list[idx] = { ...list[idx], term: e.target.value };
                        setSettings({ ...settings, pronunciationDictionary: list });
                      }}
                      className="rounded-md border border-sandal-border bg-white px-2.5 py-1.5 text-xs text-navy sm:col-span-4"
                    />
                    <input
                      value={entry.pronunciation}
                      placeholder="Spoken alias"
                      onChange={(e) => {
                        const list = [...(settings.pronunciationDictionary || DEFAULT_PRONUNCIATION_DICTIONARY)];
                        list[idx] = { ...list[idx], pronunciation: e.target.value };
                        setSettings({ ...settings, pronunciationDictionary: list });
                      }}
                      className="rounded-md border border-sandal-border bg-white px-2.5 py-1.5 text-xs text-navy sm:col-span-4"
                    />
                    <input
                      value={entry.ipa || ''}
                      placeholder="Optional IPA"
                      onChange={(e) => {
                        const list = [...(settings.pronunciationDictionary || DEFAULT_PRONUNCIATION_DICTIONARY)];
                        list[idx] = { ...list[idx], ipa: e.target.value };
                        setSettings({ ...settings, pronunciationDictionary: list });
                      }}
                      className="rounded-md border border-sandal-border bg-white px-2.5 py-1.5 font-mono text-xs text-navy sm:col-span-3"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const list = (settings.pronunciationDictionary || DEFAULT_PRONUNCIATION_DICTIONARY).filter(
                          (_, i) => i !== idx
                        );
                        setSettings({ ...settings, pronunciationDictionary: list });
                      }}
                      className="inline-flex items-center justify-center rounded-md border border-red-200 bg-red-50 px-2 text-red-700 hover:bg-red-100 sm:col-span-1"
                      aria-label="Remove entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'sections' && (
        <div className="space-y-4">
          {SECTION_KEYS.map((key) => {
            const def =
              DEFAULT_SECTION_EXPLANATIONS[key as keyof typeof DEFAULT_SECTION_EXPLANATIONS];
            const entry = settings.explanations?.sections?.[key] || def;
            return (
              <div key={key} className="rounded-2xl border border-sandal-border bg-white p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-navy">{entry.title}</h3>
                <TextAreaField
                  label="Quick Overview"
                  rows={2}
                  value={entry.overview}
                  onChange={(v) => updateExplanation('sections', key, 'overview', v)}
                />
                <TextAreaField
                  label="Explain in Detail"
                  rows={3}
                  value={entry.detailed}
                  onChange={(v) => updateExplanation('sections', key, 'detailed', v)}
                />
                <TextAreaField
                  label="Technical Explanation"
                  rows={2}
                  value={entry.technical}
                  onChange={(v) => updateExplanation('sections', key, 'technical', v)}
                />
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'projects' && (
        <div className="space-y-4">
          {PROJECT_LIST.map((p) => {
            const def = DEFAULT_PROJECT_EXPLANATIONS[p.slug];
            const entry = settings.explanations?.projects?.[p.slug] || def;
            return (
              <div key={p.slug} className="rounded-2xl border border-sandal-border bg-white p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-navy">{p.name}</h3>
                <TextAreaField
                  label="Quick Overview"
                  rows={2}
                  value={entry.overview}
                  onChange={(v) => updateExplanation('projects', p.slug, 'overview', v)}
                />
                <TextAreaField
                  label="Explain in Detail"
                  rows={4}
                  value={entry.detailed}
                  onChange={(v) => updateExplanation('projects', p.slug, 'detailed', v)}
                />
                <TextAreaField
                  label="Technical Explanation"
                  rows={3}
                  value={entry.technical}
                  onChange={(v) => updateExplanation('projects', p.slug, 'technical', v)}
                />
              </div>
            );
          })}
        </div>
      )}
    </form>
  );
}

function TextAreaField({
  label,
  value,
  rows,
  onChange,
}: {
  label: string;
  value: string;
  rows: number;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-navy/65">
        {label}
      </label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-sandal-border bg-sandal-cream/50 px-3 py-2 text-xs leading-relaxed text-navy focus:border-orange-accent focus:bg-white focus:outline-none"
      />
    </div>
  );
}
