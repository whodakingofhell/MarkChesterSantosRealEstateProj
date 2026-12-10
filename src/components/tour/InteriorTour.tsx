'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildLayout, type ListingInput } from '@/lib/tour/layout';
import { buildNarration, type NarrationInput } from '@/lib/tour/narration';
import { VoiceRing } from './VoiceRing';
import { FloorMap } from './FloorMap';
import { VoicePlayer } from './voice';
import type { TourScene } from './TourScene';
import type { PanoViewer } from './PanoViewer';

type Props = NarrationInput & ListingInput;

// Rendered assets live in /public/tour/<listingId>/manifest.json (made by scripts/tour).
interface ManifestStop { pano?: string; audio?: string; text?: string; heading?: number; pos?: [number, number] }
interface Manifest { version: number; voice?: string; stops: Record<string, ManifestStop> }

export function InteriorTour(props: Props) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => buildLayout(props), [props.id]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lines = useMemo(() => buildNarration(layout, props), [layout]);
  const allStops = layout.stops;
  const base = `/tour/${props.id}/`;

  const host = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const scene = useRef<TourScene | null>(null);
  const pano = useRef<PanoViewer | null>(null);
  const voice = useRef<VoicePlayer | null>(null);
  const abort = useRef<AbortController | null>(null);
  const playing = useRef(false);

  const [manifest, setManifest] = useState<Manifest | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState(allStops[0].id);
  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [level, setLevel] = useState(0);
  const [yaw, setYaw] = useState(0);
  const mutedRef = useRef(muted);

  // which stops can be shown: with panoramas, the overview is spoken over the first room
  const hasPano = !!manifest && Object.values(manifest.stops).some((s) => s.pano);
  const stops = useMemo(() => (hasPano ? allStops.filter((s) => s.id === 'overview' || manifest!.stops[s.id]?.pano) : allStops), [hasPano, allStops, manifest]);
  const firstView = hasPano ? stops.find((s) => manifest!.stops[s.id]?.pano)!.id : allStops[0].id;
  const viewOf = useCallback((id: string) => (hasPano && !manifest!.stops[id]?.pano ? firstView : id), [hasPano, manifest, firstView]);

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // look for rendered rooms + recorded voice (cheap JSON, fetched when the section mounts)
  useEffect(() => {
    let off = false;
    fetch(`${base}manifest.json`).then((r) => (r.ok ? r.json() : null)).then((m) => { if (!off) setManifest(m); }).catch(() => { if (!off) setManifest(null); });
    return () => { off = true; };
  }, [base]);

  // load the viewer only when the tour is opened
  useEffect(() => {
    if (!open || !host.current || manifest === undefined || pano.current || scene.current) return;
    let cancelled = false;
    const el = host.current;
    (hasPano
      ? import('./PanoViewer').then(({ PanoViewer }) => {
          if (cancelled) return;
          const v = new PanoViewer(el, { reducedMotion: reduced });
          v.onLook = (y) => setYaw(y);
          pano.current = v;
        })
      : import('./TourScene').then(({ TourScene }) => {
          if (cancelled) return;
          const dark = document.documentElement.classList.contains('dark');
          scene.current = new TourScene(el, layout, { reducedMotion: reduced, dark });
        })
    ).then(() => { if (!cancelled) setReady(true); }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [open, manifest, hasPano, layout, reduced]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      scene.current?.setRunning(e.isIntersecting);
      pano.current?.setRunning(e.isIntersecting);
      if (!e.isIntersecting) { playing.current = false; setIsPlaying(false); abort.current?.abort(); }
    }, { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => () => {
    abort.current?.abort();
    voice.current?.dispose();
    scene.current?.dispose();
    pano.current?.dispose();
    scene.current = null; pano.current = null;
  }, []);

  const wait = (ms: number, signal: AbortSignal) => new Promise<void>((r) => {
    const t = setTimeout(r, ms);
    signal.addEventListener('abort', () => { clearTimeout(t); r(); }, { once: true });
  });

  const say = useCallback(async (id: string, signal: AbortSignal) => {
    const line = { text: manifest?.stops[id]?.text ?? lines[id].text };
    const audio = manifest?.stops[id]?.audio;
    setSpeaking(true);
    if (audio && !mutedRef.current) {
      if (!voice.current) { voice.current = new VoicePlayer(); voice.current.onLevel = setLevel; }
      await voice.current.play(base + audio, signal);
    }
    // no recording, or muted: leave time to read the caption
    if (!signal.aborted && (!audio || mutedRef.current)) await wait(Math.min(9000, 1600 + line.text.length * 42), signal);
    setSpeaking(false);
  }, [lines, manifest, base]);

  const go = useCallback(async (id: string) => {
    abort.current?.abort();
    voice.current?.stop();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setCurrent(id);
    const view = viewOf(id);
    if (pano.current && manifest) {
      await pano.current.show({ id: view, src: base + manifest.stops[view].pano!, heading: manifest.stops[view].heading ?? 0 });
      setYaw(0);
      // warm up the next room
      const i = stops.findIndex((s) => s.id === id);
      const nxt = stops[i + 1] && manifest.stops[viewOf(stops[i + 1].id)];
      if (nxt?.pano) pano.current.preload(base + nxt.pano);
      if (nxt?.audio) voice.current?.preload(base + nxt.audio);
    } else if (scene.current) {
      await scene.current.goTo(allStops.find((s) => s.id === id)!);
    }
    if (ctrl.signal.aborted) return ctrl.signal;
    await say(id, ctrl.signal);
    return ctrl.signal;
  }, [viewOf, manifest, base, stops, allStops, say]);

  const playFrom = useCallback(async (startIndex: number) => {
    playing.current = true;
    setIsPlaying(true);
    pano.current?.setDrift(true);
    for (let i = startIndex; i < stops.length; i++) {
      const signal = await go(stops[i].id);
      if (signal.aborted || !playing.current) return;
      await new Promise((r) => setTimeout(r, 700));
      if (!playing.current) return;
    }
    playing.current = false;
    setIsPlaying(false);
    pano.current?.setDrift(false);
  }, [stops, go]);

  const pause = () => {
    playing.current = false;
    setIsPlaying(false);
    abort.current?.abort();
    voice.current?.stop();
    pano.current?.setDrift(false);
    setSpeaking(false);
  };

  const start = async () => {
    // create the audio element inside the click so mobile browsers allow playback
    if (!voice.current) { voice.current = new VoicePlayer(); voice.current.onLevel = setLevel; }
    setOpen(true);
  };
  // begin once the viewer is ready
  const started = useRef(false);
  useEffect(() => {
    if (ready && open && !started.current) { started.current = true; playFrom(0); }
  }, [ready, open, playFrom]);

  const pick = (id: string) => {
    playing.current = false;
    setIsPlaying(false);
    pano.current?.setDrift(false);
    go(id);
  };

  const toggleMute = () => {
    const next = !muted;
    mutedRef.current = next;
    setMuted(next);
    voice.current?.setMuted(next);
  };

  const idx = stops.findIndex((s) => s.id === current);
  const line = { ...lines[current], text: manifest?.stops[current]?.text ?? lines[current].text };
  const label = (id: string) => allStops.find((s) => s.id === id)?.label ?? '';
  const view = viewOf(current);
  const ms = manifest?.stops[view];
  const curStop = allStops.find((s) => s.id === view)!;
  const nextIds = line.suggest.filter((id) => stops.some((s) => s.id === id));
  const hasVoice = !!manifest && Object.values(manifest.stops).some((s) => s.audio);
  const plot = layout.mode === 'plot';

  return (
    <div ref={wrap} className="min-w-0 max-w-full">
      <div className="relative overflow-hidden border border-secondary-200 bg-[#1a1a18] dark:border-secondary-750">
        <div ref={host} className="relative aspect-[3/4] w-full overflow-hidden sm:aspect-[16/9]" />

        {!open && (
          <div className="absolute inset-0 grid place-items-center bg-[#1a1a18] p-6 text-center text-white">
            <div className="max-w-md">
              <VoiceRing level={0} speaking={false} className="mx-auto h-24 w-24" />
              <p className="mt-4 font-serif text-2xl">{plot ? 'Walk the lot' : 'Step inside'}</p>
              <p className="mt-2 text-sm text-white/70">
                {plot
                  ? `A guided walk around this ${props.lotArea ? `${props.lotArea.toLocaleString()} sqm ` : ''}lot, ${stops.length - 1} stops.`
                  : `A guided walk through ${stops.length - 1} rooms, laid out from this listing's own details.`}
              </p>
              <button type="button" onClick={start} disabled={manifest === undefined} className="btn-primary mt-5">Start the tour</button>
              <p className="mt-3 text-xs text-white/50">{hasVoice ? 'Narrated. Turn your sound on, or mute it any time.' : 'Captions only for this listing.'}</p>
            </div>
          </div>
        )}

        {open && !ready && !failed && (
          <div className="absolute inset-0 grid place-items-center text-sm text-white/70">Preparing the rooms…</div>
        )}
        {failed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/70">
            This device can&apos;t show the tour. Try a newer browser.
          </div>
        )}

        {open && ready && !failed && (
          <>
            {/* floor plan */}
            {(ms?.pos || !hasPano) && (
              <div className="pointer-events-auto absolute left-3 top-3 hidden h-28 w-36 rounded-md bg-black/55 p-1.5 ring-1 ring-white/10 backdrop-blur-sm sm:block">
                <FloorMap
                  layout={layout}
                  floor={curStop.floor}
                  current={view}
                  pos={ms?.pos}
                  heading={ms?.heading !== undefined ? ms.heading - yaw : undefined}
                  onPick={pick}
                />
              </div>
            )}

            {/* top controls */}
            <div className="absolute right-3 top-3 flex gap-2">
              <button type="button" onClick={() => (isPlaying ? pause() : playFrom(idx >= stops.length - 1 ? 0 : idx + (speaking ? 0 : 1)))}
                className="rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-sm">
                {isPlaying ? 'Pause' : 'Play tour'}
              </button>
              {hasVoice && (
                <button type="button" aria-pressed={muted} onClick={toggleMute}
                  className="rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-sm">
                  {muted ? 'Sound off' : 'Sound on'}
                </button>
              )}
            </div>

            {/* guide: voice ring + caption + next steps */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/40 to-transparent p-3 pt-10 sm:p-4 sm:pt-12">
              <div className="flex items-end gap-3">
                <VoiceRing level={level} speaking={speaking} className="h-12 w-12 shrink-0 sm:h-14 sm:w-14" />
                <div className="pointer-events-auto min-w-0 max-w-xl text-white">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#e8d3a4]">{label(current)}</p>
                  <p aria-live="polite" className="mt-1 text-[13px] leading-relaxed sm:text-sm">{line.text}</p>
                  {!isPlaying && !speaking && nextIds.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {nextIds.map((id, i) => (
                        <button key={id} type="button" onClick={() => pick(id)}
                          className={`rounded-full px-3 py-1.5 text-xs font-medium ${i === 0 ? 'bg-[#e8d3a4] text-ink' : 'border border-white/40 text-white hover:border-white'}`}>
                          {i === 0 ? `Next: ${label(id)}` : label(id)}
                        </button>
                      ))}
                      {idx > 0 && idx + 1 < stops.length && (
                        <button type="button" onClick={() => playFrom(idx + 1)} className="rounded-full px-3 py-1.5 text-xs text-white/80 underline underline-offset-2">
                          Continue the tour
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {open && !failed && (
        <nav aria-label="Tour stops" className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {stops.map((s, i) => (
            <button key={s.id} type="button" onClick={() => pick(s.id)} aria-current={s.id === current ? 'step' : undefined}
              className={`shrink-0 whitespace-nowrap border px-3 py-2 text-sm transition-colors ${s.id === current ? 'border-ink bg-ink text-ivory dark:border-primary-300 dark:bg-primary-300 dark:text-ink' : 'border-secondary-300 text-secondary-700 hover:border-ink dark:border-secondary-700 dark:text-secondary-300'}`}>
              <span className="mr-1.5 text-xs opacity-60">{String(i + 1).padStart(2, '0')}</span>
              {s.id === 'overview' ? 'Welcome' : s.label}{layout.floorsCount > 1 && s.id !== 'overview' ? <span className="ml-1 text-xs opacity-60">{s.floor ? '2F' : '1F'}</span> : null}
            </button>
          ))}
        </nav>
      )}
      <p className="mt-2 text-xs text-secondary-500">
        {hasPano
          ? `Illustrative 3D render${plot ? ' of the lot' : 's'}, built from this listing's details. Not photographs of the actual ${plot ? 'property' : 'interior'}. Drag to look around.`
          : `Illustrative 3D ${plot ? 'view of the lot' : 'layout'}, built from this listing's details. Not the actual ${plot ? 'survey' : 'interior'}. Drag to look around.`}
        {hasVoice ? ' Narration is a computer-generated voice.' : ''}
      </p>
    </div>
  );
}
