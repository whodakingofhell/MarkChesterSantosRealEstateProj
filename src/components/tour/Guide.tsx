'use client';

// Mika, the tour guide. An original illustrated character drawn in SVG.
// Moods drive small gestures: wave (hello), point (suggesting), talk.

export type GuideMood = 'idle' | 'wave' | 'talk' | 'point' | 'think';

export function Guide({ mood, mouthOpen, className = '' }: { mood: GuideMood; mouthOpen: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={`guide guide--${mood} ${className}`} role="img" aria-label="Mika, your tour guide">
      <defs>
        <linearGradient id="g-blazer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2724" />
          <stop offset="1" stopColor="#1a1816" />
        </linearGradient>
      </defs>
      <g className="guide__body">
        {/* shadow */}
        <ellipse cx="60" cy="146" rx="30" ry="3.5" fill="#000" opacity=".12" />
        {/* torso */}
        <path d="M30 150 C30 112 40 100 60 100 C80 100 90 112 90 150 Z" fill="url(#g-blazer)" />
        <path d="M52 101 L60 122 L68 101 Z" fill="#f4efe6" />
        <path d="M60 104 L57 108 L60 126 L63 108 Z" fill="#b08d57" />
        <circle cx="60" cy="134" r="1.6" fill="#b08d57" />
        {/* left arm (resting) */}
        <path d="M34 112 C26 124 26 136 31 146" stroke="#211f1c" strokeWidth="9" strokeLinecap="round" fill="none" />
        {/* right arm (gestures) */}
        <g className="guide__arm">
          <path d="M86 112 C96 118 100 126 100 134" stroke="#211f1c" strokeWidth="9" strokeLinecap="round" fill="none" />
          <circle cx="100" cy="137" r="5" fill="#c99a76" />
        </g>
        {/* neck + head */}
        <rect x="54" y="88" width="12" height="14" rx="5" fill="#bf8f6b" />
        <g className="guide__head">
          <ellipse cx="60" cy="62" rx="27" ry="30" fill="#c99a76" />
          {/* hair */}
          <path d="M33 60 C30 34 46 26 62 27 C80 28 90 40 87 60 C84 50 78 44 70 42 C62 48 46 50 36 50 Z" fill="#1d1a17" />
          <path d="M33 60 C32 70 35 78 38 82 L38 60 Z" fill="#1d1a17" />
          {/* ears */}
          <ellipse cx="33.5" cy="66" rx="3.5" ry="5" fill="#bf8f6b" />
          <ellipse cx="86.5" cy="66" rx="3.5" ry="5" fill="#bf8f6b" />
          <circle cx="86.5" cy="71" r="1.4" fill="#b08d57" />
          {/* brows */}
          <path className="guide__brow" d="M44 55 Q50 52 55 55" stroke="#1d1a17" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path className="guide__brow" d="M65 55 Q70 52 76 55" stroke="#1d1a17" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* eyes */}
          <g className="guide__eyes">
            <ellipse cx="50" cy="64" rx="3" ry="3.6" fill="#1d1a17" />
            <ellipse cx="70" cy="64" rx="3" ry="3.6" fill="#1d1a17" />
            <circle cx="51" cy="62.8" r="1" fill="#fff" />
            <circle cx="71" cy="62.8" r="1" fill="#fff" />
          </g>
          {/* cheeks */}
          <ellipse cx="44" cy="74" rx="4.5" ry="2.6" fill="#d9776a" opacity=".28" />
          <ellipse cx="76" cy="74" rx="4.5" ry="2.6" fill="#d9776a" opacity=".28" />
          {/* mouth */}
          {mouthOpen ? (
            <path d="M53 78 Q60 87 67 78 Q60 81 53 78 Z" fill="#6b2f2a" />
          ) : (
            <path d="M53 78 Q60 84 67 78" stroke="#6b2f2a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          )}
        </g>
      </g>
    </svg>
  );
}
