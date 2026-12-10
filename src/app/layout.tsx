import type { Metadata } from 'next';
import { Cormorant_Garamond, Jost } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import '@/styles/globals.css';
import { Providers } from '@/components/Providers';
import { Navbar } from '@/components/Navbar';
import { SessionTimeout } from '@/components/SessionTimeout';
import { Chatbot } from '@/components/Chatbot';
import { SiteFooter } from '@/components/SiteFooter';
import { MotionObserver } from '@/components/MotionObserver';
import { StairWipe } from '@/components/studio/StairWipe';
import { stairBootScript } from '@/components/studio/boot';
import { Shortcuts } from '@/components/studio/Shortcuts';

const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal'],
  variable: '--font-serif',
  display: 'swap',
});
const sans = Jost({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'Skyland Homes: property listings and appraisal (portfolio demo)',
    template: '%s | Skyland Homes',
  },
  description: 'Skyland Homes is a portfolio demo of a Philippine property listing and appraisal platform, built by Mark Chester Santos. Listings are examples.',
  keywords: [
    'real estate broker Philippines', 'licensed real estate appraiser', 'property management Philippines',
    'Skyland Homes', 'real estate platform', 'property appraisal',
    'Manila real estate', 'Cebu properties', 'Davao real estate', 'Philippine property',
    'real estate transaction tracking',
  ],
  authors: [{ name: 'Mark Chester Santos', url: 'https://mcs-portfolio.vercel.app' }],
  creator: 'Mark Chester Santos',
  publisher: 'Mark Chester Santos',
  metadataBase: new URL('https://philippine-skyland.vercel.app'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_PH',
    url: 'https://philippine-skyland.vercel.app',
    siteName: 'Skyland Homes',
    title: 'Skyland Homes (portfolio demo)',
    description: 'Skyland Homes is a portfolio demo of a Philippine property listing and appraisal platform, built by Mark Chester Santos. Listings are examples.',
    images: [
      {
        url: '/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'Skyland Homes',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Skyland Homes (portfolio demo)',
    description: 'Skyland Homes is a portfolio demo of a Philippine property listing and appraisal platform, built by Mark Chester Santos. Listings are examples.',
    images: ['/og-image.svg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  verification: {
    google: 'google745da16c350fda3d',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${serif.variable} ${sans.variable}`}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                document.documentElement.classList.add('js');
                ${stairBootScript}
                try {
                  var theme = localStorage.getItem('theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (theme === 'dark' || (!theme && prefersDark)) {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-secondary-50 dark:bg-secondary-900 text-ink dark:text-secondary-100">
        <Providers>
          <SessionTimeout />
          <Navbar />
          {children}
          <SiteFooter />
          <MotionObserver />
          <Chatbot />
          <Shortcuts />
          <StairWipe />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
