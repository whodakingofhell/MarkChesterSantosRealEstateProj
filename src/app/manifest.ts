import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Skyland Homes',
    short_name: 'Skyland Homes',
    description: 'Skyland Homes is a portfolio demo of a Philippine property platform: search listings, compare homes, and book a viewing.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F0EEE7',
    theme_color: '#304A40',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
