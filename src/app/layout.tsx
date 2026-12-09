import type { Metadata } from 'next';
import { Cormorant_Garamond, Jost } from 'next/font/google';
import '@/styles/globals.css';
import { Providers } from '@/components/Providers';
import { Navbar } from '@/components/Navbar';
import { SessionTimeout } from '@/components/SessionTimeout';
import { Chatbot } from '@/components/Chatbot';
import { SiteFooter } from '@/components/SiteFooter';
import { MotionObserver } from '@/components/MotionObserver';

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
    default: 'Philippine Skyland MGT and DEVT OPC (PPSMDO) - Licensed Real Estate Broker and Appraiser | Nelson Aczon',
    template: '%s | Philippine Skyland',
  },
  description: 'Homes, lots and commercial property across the Philippines, handled by a PRC-licensed broker and appraiser. Browse listings or book an appraisal. Globe +63 917 472 2107, Smart +63 960 477 4147.',
  keywords: [
    'real estate broker Philippines', 'licensed real estate appraiser', 'property management Philippines',
    'Nelson Aczon', 'PPSMDO', 'Philippine Skyland', 'real estate platform', 'property appraisal',
    'Manila real estate', 'Cebu properties', 'Davao real estate', 'Philippine property',
    'broker license Philippines', 'PRC licensed broker', 'real estate transaction tracking',
  ],
  authors: [{ name: 'Nelson Aczon' }],
  creator: 'Nelson Aczon',
  publisher: 'Philippine Skyland MGT and DEVT OPC (PPSMDO)',
  metadataBase: new URL('https://philippine-skyland.vercel.app'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_PH',
    url: 'https://philippine-skyland.vercel.app',
    siteName: 'Philippine Skyland MGT and DEVT OPC (PPSMDO)',
    title: 'Philippine Skyland: Licensed Real Estate Broker and Appraiser',
    description: 'Homes, lots and commercial property across the Philippines, handled by a PRC-licensed broker and appraiser.',
    images: [
      {
        url: '/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'Philippine Skyland MGT and DEVT OPC',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Philippine Skyland: Licensed Real Estate Broker and Appraiser',
    description: 'Homes, lots and commercial property across the Philippines, handled by a PRC-licensed broker and appraiser.',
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
        </Providers>
      </body>
    </html>
  );
}
