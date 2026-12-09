import Link from 'next/link';

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-secondary-200 bg-white dark:border-secondary-750 dark:bg-secondary-950">
      <div className="wrap grid gap-10 py-16 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <p className="font-serif text-3xl text-ink dark:text-white">Philippine Skyland</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-secondary-600 dark:text-secondary-400">
            Philippine Skyland MGT and DEVT OPC (PPSMDO). PRC-licensed real estate broker and appraiser, led by Nelson Aczon.
          </p>
        </div>
        <nav aria-label="Explore">
          <p className="kicker mb-4">Explore</p>
          <ul className="space-y-2.5 text-sm text-secondary-700 dark:text-secondary-300">
            <li><Link href="/properties" className="hover:text-primary-700 dark:hover:text-primary-300">All properties</Link></li>
            <li><Link href="/profile/nelson-aczon" className="hover:text-primary-700 dark:hover:text-primary-300">Our broker</Link></li>
            <li><Link href="/blog" className="hover:text-primary-700 dark:hover:text-primary-300">Journal</Link></li>
            <li><Link href="/faq" className="hover:text-primary-700 dark:hover:text-primary-300">FAQ</Link></li>
          </ul>
        </nav>
        <div>
          <p className="kicker mb-4">Contact</p>
          <ul className="space-y-2.5 text-sm text-secondary-700 dark:text-secondary-300">
            <li><a href="tel:+639174722107" className="hover:text-primary-700 dark:hover:text-primary-300">Globe +63 917 472 2107</a></li>
            <li><a href="tel:+639604774147" className="hover:text-primary-700 dark:hover:text-primary-300">Smart +63 960 477 4147</a></li>
            <li><a href="mailto:nelsonaczon@gmail.com" className="hover:text-primary-700 dark:hover:text-primary-300">nelsonaczon@gmail.com</a></li>
          </ul>
        </div>
        <nav aria-label="Legal">
          <p className="kicker mb-4">Legal</p>
          <ul className="space-y-2.5 text-sm text-secondary-700 dark:text-secondary-300">
            <li><Link href="/privacy" className="hover:text-primary-700 dark:hover:text-primary-300">Privacy policy</Link></li>
            <li><Link href="/terms" className="hover:text-primary-700 dark:hover:text-primary-300">Terms of service</Link></li>
          </ul>
        </nav>
      </div>
      <div className="wrap flex flex-col gap-2 border-t border-secondary-200 py-6 text-xs text-secondary-500 dark:border-secondary-750 dark:text-secondary-500 sm:flex-row sm:justify-between">
        <p>© {year} Philippine Skyland MGT and DEVT OPC (PPSMDO). All rights reserved.</p>
        <p>Home page photos are licensed examples from Unsplash, not current listings.</p>
      </div>
    </footer>
  );
}
