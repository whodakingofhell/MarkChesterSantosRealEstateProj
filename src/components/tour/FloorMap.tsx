'use client';

import type { Layout } from '@/lib/tour/layout';

// Small floor plan with a "you are here" dot and view cone.
export function FloorMap({ layout, floor, current, pos, heading, onPick }: {
  layout: Layout;
  floor: number;
  current: string;
  pos?: [number, number];
  heading?: number;
  onPick: (id: string) => void;
}) {
  const plot = layout.mode === 'plot' && layout.plot;
  const W = plot ? layout.plot!.w : layout.footprint.w;
  const D = plot ? layout.plot!.d : layout.footprint.d;
  const pad = plot ? 8 : 0.6;
  const minZ = plot ? -8 : -pad;
  const maxZ = plot ? D + 6 : D + pad;
  const vb = `${-pad} ${minZ} ${W + 2 * pad} ${maxZ - minZ}`;
  const rooms = layout.rooms.filter((r) => r.floor === floor);
  const stopFor = (roomId: string) => layout.stops.find((s) => s.roomId === roomId);
  const cone = 0.55;
  const r = Math.max(W, D) * 0.16;
  return (
    <svg viewBox={vb} className="h-full w-full" role="img" aria-label="Floor plan">
      {plot ? (
        <>
          <rect x={-pad} y={D + 2} width={W + 2 * pad} height={4} fill="#7fb3c4" opacity="0.5" />
          <rect x={-pad} y={-7.5} width={W + 2 * pad} height={3} fill="#9a9a96" opacity="0.5" />
          <rect x={0} y={0} width={W} height={D} fill="none" stroke="#c9a96e" strokeWidth={0.35} strokeDasharray="1 0.8" />
        </>
      ) : rooms.map((rm) => {
        const s = stopFor(rm.id);
        const on = s?.id === current;
        return (
          <g key={rm.id} onClick={() => s && onPick(s.id)} className={s ? 'cursor-pointer' : ''}>
            <rect x={rm.x} y={rm.z} width={rm.w} height={rm.d} fill={on ? 'rgba(201,169,110,0.35)' : 'rgba(255,255,255,0.08)'} stroke="rgba(255,255,255,0.65)" strokeWidth={0.08} />
            {rm.w > 1.8 && rm.d > 1.4 && (
              <text x={rm.x + rm.w / 2} y={rm.z + rm.d / 2} fontSize={0.55} textAnchor="middle" dominantBaseline="middle" fill="rgba(255,255,255,0.8)">{rm.label}</text>
            )}
          </g>
        );
      })}
      {pos && heading !== undefined && (
        <g transform={`translate(${pos[0]} ${pos[1]})`}>
          <path
            d={`M0 0 L${Math.sin(heading - cone) * r} ${Math.cos(heading - cone) * r} A${r} ${r} 0 0 0 ${Math.sin(heading + cone) * r} ${Math.cos(heading + cone) * r} Z`}
            fill="rgba(201,169,110,0.45)"
          />
          <circle r={Math.max(W, D) * 0.022} fill="#f6e7c4" stroke="#141413" strokeWidth={Math.max(W, D) * 0.006} />
        </g>
      )}
    </svg>
  );
}
