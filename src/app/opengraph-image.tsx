import { ImageResponse } from 'next/og';

// PNG share card. Facebook, LinkedIn and X ignore SVG og:images, so the old
// /og-image.svg never showed up when the link was shared.
export const alt = 'Skyland Homes: Philippine property listings and appraisal, a portfolio demo by Mark Chester Santos';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: '#FAF8F4',
          color: '#1A1816',
          fontFamily: 'serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 56, height: 56, border: '2px solid #866737', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, color: '#866737' }}>S</div>
          <div style={{ fontSize: 30, letterSpacing: 1 }}>Skyland Homes</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 76, lineHeight: 1.05, maxWidth: 940 }}>Property listings and appraisal for the Philippines</div>
          <div style={{ fontSize: 30, color: '#5C564F', fontFamily: 'sans-serif' }}>Portfolio demo by Mark Chester Santos. Listings are examples.</div>
        </div>
        <div style={{ height: 2, width: '100%', background: '#E6E1D8' }} />
      </div>
    ),
    size,
  );
}
