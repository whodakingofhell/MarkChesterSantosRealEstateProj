import type { Metadata } from 'next';
import { Playfair_Display, Manrope } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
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
import { TiltSpotlight } from '@/components/studio/TiltSpotlight';

const serif = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal'],
  variable: '--font-serif',
  display: 'swap',
});
const sans = Manrope({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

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
  openGraph: {
    type: 'website',
    locale: 'en_PH',
    siteName: 'Skyland Homes',
    title: 'Skyland Homes (portfolio demo)',
    description: 'Skyland Homes is a portfolio demo of a Philippine property listing and appraisal platform, built by Mark Chester Santos. Listings are examples.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Skyland Homes (portfolio demo)',
    description: 'Skyland Homes is a portfolio demo of a Philippine property listing and appraisal platform, built by Mark Chester Santos. Listings are examples.',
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
  // Search Console: the HTML-file method lives at /google745da16c350fda3d.html.
  // Meta-tag method: the owner's Search Console token (override with NEXT_PUBLIC_GSC_VERIFICATION).
  verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION ?? 'YcaeUuoo-kEFDwEuasEwqpO5Ihl06qTV3i_UCVUo3NI' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${serif.variable} ${sans.variable}`}>
      <head>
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
          <TiltSpotlight />
          <StairWipe />
        </Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
