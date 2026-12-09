'use client';

import { useEffect, useRef, useState } from 'react';
import { MAPS_KEY, loadGoogleMaps } from '@/lib/google-maps';
import 'maplibre-gl/dist/maplibre-gl.css';

interface Props {
  lat: number;
  lng: number;
  label: string;
  /** Orbit radius in metres. Smaller is closer. */
  range?: number;
  className?: string;
  /** Short line under the map. */
  note?: string;
}

/** Rough MapLibre zoom for a Google-style camera range in metres. */
function zoomFor(range: number) {
  return Math.max(12, Math.min(18, 16.8 - Math.log2(range / 500)));
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 3D flyover: flies in, then circles the pin. Drag to explore.
 * With NEXT_PUBLIC_GOOGLE_MAPS_API_KEY set it uses Google's photorealistic 3D
 * map. Without it, it falls back to a free MapLibre map (OpenFreeMap tiles,
 * extruded buildings). Loads only when scrolled near.
 */
export function Flyover3D({ lat, lng, label, range = 550, className = '', note }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const playingRef = useRef(false);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [playing, setPlaying] = useState(false);

  const camera = { center: { lat, lng, altitude: 0 }, range, tilt: 67, heading: 0 };

  const engine = MAPS_KEY ? 'google' : 'maplibre';
  const rafRef = useRef(0);

  function orbit() {
    const map = mapRef.current;
    if (!map || !playingRef.current) return;
    if (engine === 'maplibre') {
      let last = performance.now();
      const step = (now: number) => {
        if (!playingRef.current) return;
        map.setBearing((map.getBearing() + (now - last) * 0.006) % 360);
        last = now;
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
      return;
    }
    map.flyCameraAround({ camera: { ...camera, heading: map.heading ?? 0 }, durationMillis: 48000, repeatCount: 1 });
    map.addEventListener('gmp-animationend', () => orbit(), { once: true });
  }

  function play() {
    playingRef.current = true;
    setPlaying(true);
    orbit();
  }

  function pause() {
    playingRef.current = false;
    setPlaying(false);
    cancelAnimationFrame(rafRef.current);
    if (engine === 'google') mapRef.current?.stopCameraAnimation?.();
  }

  function reset() {
    const map = mapRef.current;
    if (!map) return;
    pause();
    if (engine === 'maplibre') map.flyTo({ center: [lng, lat], zoom: zoomFor(range), pitch: 62, bearing: 0, duration: 1800 });
    else map.flyCameraTo({ endCamera: camera, durationMillis: 1800 });
  }

  useEffect(() => {
    if (!host.current) return;
    const el = host.current;
    let cancelled = false;

    const io = new IntersectionObserver(
      async (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setState('loading');
        if (engine === 'maplibre') {
          try {
            const maplibregl = (await import('maplibre-gl')).default;
            if (cancelled) return;
            const reduced = prefersReducedMotion();
            const slot = el.querySelector('[data-map-slot]') as HTMLElement;
            const map = new maplibregl.Map({
              container: slot,
              style: 'https://tiles.openfreemap.org/styles/liberty',
              center: [lng, lat],
              zoom: reduced ? zoomFor(range) : zoomFor(range) - 2.5,
              pitch: reduced ? 62 : 30,
              bearing: reduced ? 0 : -30,
              maxPitch: 75,
              cooperativeGestures: true,
              attributionControl: { compact: true },
            });
            new maplibregl.Marker({ color: '#866737' }).setLngLat([lng, lat]).addTo(map);
            mapRef.current = map;
            const giveUp = setTimeout(() => { if (!cancelled && !map.loaded()) setState('error'); }, 20000);
            map.once('load', () => clearTimeout(giveUp));
            map.on('mousedown', () => pause());
            map.on('touchstart', () => pause());
            map.once('load', () => {
              if (cancelled) return;
              slot.querySelector('canvas')?.setAttribute('aria-label', `3D map of ${label}`);
              setState('ready');
              if (!reduced) {
                map.flyTo({ center: [lng, lat], zoom: zoomFor(range), pitch: 62, bearing: 0, duration: 4500, essential: false });
                map.once('moveend', () => play());
              }
            });
            map.on('error', () => { /* tile hiccups are non-fatal */ });
          } catch {
            if (!cancelled) setState('error');
          }
          return;
        }
        try {
          const google = await loadGoogleMaps();
          const { Map3DElement, Marker3DElement } = await google.maps.importLibrary('maps3d');
          if (cancelled) return;
          const reduced = prefersReducedMotion();
          const map = new Map3DElement({
            center: { lat, lng, altitude: 0 },
            range: reduced ? range : range * 5,
            tilt: reduced ? 67 : 45,
            heading: reduced ? 0 : -30,
            mode: 'SATELLITE',
          });
          map.style.width = '100%';
          map.style.height = '100%';
          map.setAttribute('aria-label', `3D map of ${label}`);
          if (Marker3DElement) {
            const marker = new Marker3DElement({ position: { lat, lng, altitude: 40 }, altitudeMode: 'RELATIVE_TO_GROUND', extruded: true, label });
            map.append(marker);
          }
          el.querySelector('[data-map-slot]')?.append(map);
          mapRef.current = map;
          map.addEventListener('gmp-click', () => pause());
          setState('ready');
          if (!reduced) {
            map.flyCameraTo({ endCamera: camera, durationMillis: 4500 });
            map.addEventListener('gmp-animationend', () => play(), { once: true });
          }
        } catch {
          if (!cancelled) setState('error');
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      playingRef.current = false;
      cancelAnimationFrame(rafRef.current);
      if (engine === 'maplibre') mapRef.current?.remove?.();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, range, label]);

  return (
    <figure ref={host} className={`relative overflow-hidden bg-secondary-900 ${className}`}>
      <div data-map-slot className="absolute inset-0" />
      {state !== 'ready' && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-secondary-300" role="status">
          {state === 'error' ? '3D view is unavailable right now.' : 'Loading 3D view'}
        </div>
      )}
      {state === 'ready' && (
        <div className="absolute bottom-3 left-3 z-10 flex gap-2">
          <button
            type="button"
            onClick={playing ? pause : play}
            className="min-h-[40px] bg-ivory/95 px-4 text-sm text-ink hover:bg-white"
            aria-pressed={playing}
          >
            {playing ? 'Pause orbit' : 'Play orbit'}
          </button>
          <button type="button" onClick={reset} className="min-h-[40px] bg-ink/80 px-4 text-sm text-ivory hover:bg-ink">
            Reset view
          </button>
        </div>
      )}
      {note && (
        <figcaption className="absolute right-3 top-3 z-10 max-w-[70%] bg-ink/70 px-2 py-1 text-[11px] leading-snug text-ivory">
          {note}
        </figcaption>
      )}
    </figure>
  );
}
