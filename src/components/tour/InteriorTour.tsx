'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildLayout, type ListingInput } from '@/lib/tour/layout';
import { buildNarration, type NarrationInput } from '@/lib/tour/narration';
import { Guide, type GuideMood } from './Guide';
import { speak, stopSpeaking, voiceSupported } from './voice';
import type { TourScene } from './TourScene';

type Props = NarrationInput & ListingInput;

export function InteriorTour(props: Props) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => buildLayout(props), [props.id]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lines = useMemo(() => buildNarration(layout, props), [layout]);
  const stops = layout.stops;

  const host = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const scene = useRef<TourScene | null>(null);
  const abort = useRef<AbortController | null>(null);
  const playing = useRef(false);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState(stops[0].id);
  const [voiceOn, setVoiceOn] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [mood, setMood] = useState<GuideMood>('wave');
  const [mouth, setMouth] = useState(false);
  const [caption, setCaption] = useState(lines[stops[0].id].text);
  const [bubbleKey, setBubbleKey] = useState(0);
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // load three.js only when the tour is opened
  useEffect(() => {
    if (!open || scene.current || !host.current) return;
    let cancelled = false;
    setLoading(true);
    import('./TourScene')
      .then(({ TourScene }) => {
        if (cancelled || !host.current) return;
        const dark = document.documentElement.classList.contains('dark');
        scene.current = new TourScene(host.current, layout, { reducedMotion: reduced, dark });
        setLoading(false);
      })
      .catch(() => { setFailed(true); setLoading(false); });
    return () => { cancelled = true; };
  }, [open, layout, reduced]);

  // pause rendering offscreen; clean up
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => scene.current?.setRunning(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => () => { abort.current?.abort(); stopSpeaking(); scene.current?.dispose(); scene.current = null; }, []);

  const say = useCallback(async (id: string, signal: AbortSignal) => {
    const line = lines[id];
    setCaption(line.text);
    setBubbleKey((k) => k + 1);
    setMood('talk');
    let flap: ReturnType<typeof setInterval> | null = null;
    if (voiceOnRef.current && voiceSupported()) {
      let last = 0;
      flap = setInterval(() => setMouth(performance.now() - last < 260 ? (m) => !m : false), 110);
      await speak(line.text, () => { last = performance.now(); }, signal, () => !voiceOnRef.current);
      // muted mid-line: leave the caption up long enough to read
      if (!voiceOnRef.current && !signal.aborted) await new Promise((r) => setTimeout(r, 2500));
    } else {
      // no voice: give people time to read, mouth moves briefly
      flap = setInterval(() => setMouth((m) => !m), 140);
      await new Promise<void>((r) => {
        const t = setTimeout(r, Math.min(9000, 1400 + line.text.length * 38));
        signal.addEventListener('abort', () => { clearTimeout(t); r(); }, { once: true });
      });
    }
    if (flap) clearInterval(flap);
    setMouth(false);
    if (!signal.aborted) setMood(line.suggest.length ? 'point' : 'idle');
  }, [lines]);

  const go = useCallback(async (id: string, opts: { speak?: boolean } = {}) => {
    abort.current?.abort();
    stopSpeaking();
    const ctrl = new AbortController();
    abort.current = ctrl;
    const stop = stops.find((s) => s.id === id)!;
    setCurrent(id);
    setMood('think');
    await scene.current?.goTo(stop);
    if (ctrl.signal.aborted) return ctrl.signal;
    if (opts.speak !== false) await say(id, ctrl.signal);
    return ctrl.signal;
  }, [stops, say]);

  const playFrom = useCallback(async (startIndex: number) => {
    playing.current = true;
    setIsPlaying(true);
    for (let i = startIndex; i < stops.length; i++) {
      const signal = await go(stops[i].id);
      if (signal.aborted || !playing.current) return;
      await new Promise((r) => setTimeout(r, 600));
      if (!playing.current) return;
    }
    playing.current = false;
    setIsPlaying(false);
  }, [stops, go]);

  const pause = () => {
    playing.current = false;
    setIsPlaying(false);
    abort.current?.abort();
    stopSpeaking();
    setMouth(false);
    setMood('idle');
  };

  const start = async () => {
    setOpen(true);
    setMood('wave');
    // wait for the scene, then say hello from the overview
    const wait = () => new Promise<void>((r) => { const t0 = Date.now(); const t = setInterval(() => { if (scene.current || Date.now() - t0 > 15000) { clearInterval(t); r(); } }, 80); });
    await wait();
    if (scene.current) playFrom(0);
  };

  const pick = (id: string) => {
    playing.current = false;
    setIsPlaying(false);
    go(id);
  };

  const idx = stops.findIndex((s) => s.id === current);
  const line = lines[current];
  const label = (id: string) => stops.find((s) => s.id === id)?.label ?? '';

  return (
    <div ref={wrap} className="min-w-0 max-w-full">
      <div className="relative overflow-hidden border border-secondary-200 bg-secondary-100 dark:border-secondary-750 dark:bg-secondary-850">
        <div ref={host} className="relative aspect-[3/4] w-full overflow-hidden sm:aspect-[16/10]" />

        {!open && (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-transparent to-black/5 p-6 text-center">
            <div className="max-w-md">
              <Guide mood="wave" mouthOpen={false} className="mx-auto h-36 w-auto" />
              <p className="mt-3 font-serif text-2xl text-ink dark:text-white">
                {layout.mode === 'plot' ? 'Walk the lot with Mika' : 'Tour the inside with Mika'}
              </p>
              <p className="mt-2 text-sm text-secondary-600 dark:text-secondary-400">
                {layout.mode === 'plot'
                  ? `A 3D walk around this ${props.lotArea ? `${props.lotArea.toLocaleString()} sqm ` : ''}lot, with a spoken guide.`
                  : `A 3D walk through ${stops.length - 1} stops, laid out from this listing's own details, with a spoken guide.`}
              </p>
              <button type="button" onClick={start} className="btn-primary mt-5">Start the tour</button>
              <p className="mt-3 text-xs text-secondary-500">Turn your sound on. You can switch the voice off any time.</p>
            </div>
          </div>
        )}

        {open && loading && (
          <div className="absolute inset-0 grid place-items-center text-sm text-secondary-600">Setting up the rooms…</div>
        )}
        {failed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-secondary-600">
            This device can&apos;t show the 3D tour. Try a newer browser.
          </div>
        )}

        {open && !failed && (
          <>
            {/* guide + speech bubble */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-2 p-3 sm:p-4">
              <Guide mood={mood} mouthOpen={mouth} className="h-24 w-auto shrink-0 drop-shadow sm:h-32" />
              <div key={bubbleKey} className="tour-bubble-enter pointer-events-auto relative mb-5 max-w-md rounded-2xl bg-white/95 p-3 text-[13px] leading-relaxed sm:text-sm text-ink shadow-sm ring-1 ring-black/5 backdrop-blur sm:p-4 dark:bg-secondary-900/95 dark:text-secondary-100 dark:ring-white/10">
                <span className="absolute -left-1.5 bottom-4 h-3 w-3 rotate-45 bg-white/95 dark:bg-secondary-900/95" aria-hidden="true" />
                <p aria-live="polite">{caption}</p>
                {!isPlaying && line.suggest.length > 0 && mood !== 'talk' && mood !== 'think' && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {line.suggest.map((id, i) => (
                      <button key={id} type="button" onClick={() => pick(id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium ${i === 0 ? 'bg-ink text-ivory dark:bg-primary-300 dark:text-ink' : 'border border-secondary-300 text-secondary-700 hover:border-ink dark:border-secondary-600 dark:text-secondary-200'}`}>
                        {i === 0 ? `Next: ${label(id)}` : label(id)}
                      </button>
                    ))}
                    {idx > 0 && (
                      <button type="button" onClick={() => playFrom(idx + 1 < stops.length ? idx + 1 : 0)} className="rounded-full px-3 py-1.5 text-xs text-secondary-600 underline underline-offset-2 dark:text-secondary-300">
                        Keep the tour going
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* top controls */}
            <div className="absolute right-3 top-3 flex gap-2">
              <button type="button" onClick={() => (isPlaying ? pause() : playFrom(idx >= stops.length - 1 ? 0 : idx))}
                className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-ink shadow-sm ring-1 ring-black/5 dark:bg-secondary-900/90 dark:text-white">
                {isPlaying ? 'Pause tour' : 'Play tour'}
              </button>
              {voiceSupported() && (
                <button type="button" aria-pressed={voiceOn} onClick={() => { const next = !voiceOn; voiceOnRef.current = next; setVoiceOn(next); if (!next) { stopSpeaking(); setMouth(false); } }}
                  className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-ink shadow-sm ring-1 ring-black/5 dark:bg-secondary-900/90 dark:text-white">
                  {voiceOn ? 'Voice on' : 'Voice off'}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* room picker */}
      {open && !failed && (
        <nav aria-label="Tour stops" className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {stops.map((s, i) => (
            <button key={s.id} type="button" onClick={() => pick(s.id)} aria-current={s.id === current ? 'step' : undefined}
              className={`shrink-0 whitespace-nowrap border px-3 py-2 text-sm transition-colors ${s.id === current ? 'border-ink bg-ink text-ivory dark:border-primary-300 dark:bg-primary-300 dark:text-ink' : 'border-secondary-300 text-secondary-700 hover:border-ink dark:border-secondary-700 dark:text-secondary-300'}`}>
              <span className="mr-1.5 text-xs opacity-60">{String(i + 1).padStart(2, '0')}</span>
              {s.label}{layout.floorsCount > 1 && s.id !== 'overview' ? <span className="ml-1 text-xs opacity-60">{s.floor ? '2F' : '1F'}</span> : null}
            </button>
          ))}
        </nav>
      )}
      <p className="mt-2 text-xs text-secondary-500">
        Illustrative 3D {layout.mode === 'plot' ? 'view of the lot' : 'layout'}, built from this listing&apos;s details. Not the actual {layout.mode === 'plot' ? 'survey' : 'interior'}. Drag to look around.
      </p>
    </div>
  );
}
