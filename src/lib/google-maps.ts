// Minimal loader for the Google Maps JavaScript API (3D maps library).
// The key is a browser key (NEXT_PUBLIC_*): restrict it by HTTP referrer
// and to the Maps JavaScript API in Google Cloud.

declare global {
  interface Window {
    google?: any;
    __skylandMapsReady?: () => void;
  }
}

export const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

let loading: Promise<any> | null = null;

export function loadGoogleMaps(): Promise<any> {
  if (!MAPS_KEY) return Promise.reject(new Error('No Google Maps key configured'));
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser only'));
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google);
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    window.__skylandMapsReady = () => resolve(window.google);
    const params = new URLSearchParams({
      key: MAPS_KEY,
      v: 'weekly',
      loading: 'async',
      callback: '__skylandMapsReady',
    });
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    s.async = true;
    s.onerror = () => {
      loading = null;
      reject(new Error('Google Maps failed to load'));
    };
    document.head.appendChild(s);
  });
  return loading;
}
