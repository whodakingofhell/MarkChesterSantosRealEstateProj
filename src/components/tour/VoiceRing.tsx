'use client';

// Calm, glowing ring that breathes with the guide's voice level (0..1).
export function VoiceRing({ level, speaking, className = '' }: { level: number; speaking: boolean; className?: string }) {
  const s = 1 + Math.min(1, level) * 0.22;
  return (
    <div className={`voice-ring ${speaking ? 'is-speaking' : ''} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
        <defs>
          <radialGradient id="vr-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f6e7c4" stopOpacity="0.9" />
            <stop offset="60%" stopColor="#c9a96e" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#c9a96e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="46" fill="rgba(20,20,18,0.72)" />
        <g style={{ transform: `scale(${s})`, transformOrigin: '50% 50%', transition: 'transform 90ms linear' }}>
          <circle cx="50" cy="50" r="26" fill="url(#vr-core)" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="#c9a96e" strokeWidth="1.4" opacity="0.95" />
        </g>
        <circle className="voice-ring__orbit" cx="50" cy="50" r="38" fill="none" stroke="#e8d3a4" strokeWidth="0.8" strokeDasharray="3 7" opacity="0.6" />
        <circle cx="50" cy="50" r="43" fill="none" stroke="#c9a96e" strokeWidth="0.5" opacity="0.35" />
      </svg>
    </div>
  );
}
