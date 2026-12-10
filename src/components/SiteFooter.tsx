import Link from 'next/link';
import { ChipWords } from './studio/ChipWords';

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-secondary-200 bg-white dark:border-secondary-750 dark:bg-secondary-950">
      <div className="wrap grid gap-4 pt-16 sm:grid-cols-2">
        <div className="note note-a">
          <p className="note-k">Buying or renting</p>
          <p className="mt-2 text-sm leading-relaxed">Search by city or type, then open a listing for photos, the 3D neighborhood view and the broker's contact options.</p>
          <Link href="/properties" className="note-link">Open the listings</Link>
        </div>
        <div className="note note-b sm:justify-self-end">
          <p className="note-k">About this demo</p>
          <p className="mt-2 text-sm leading-relaxed">Built by Mark Chester Santos to show a full property platform. Questions about how it works are welcome.</p>
          <a href="mailto:chesrakzxc@gmail.com?subject=Skyland%20Homes%20demo" className="note-link">Send a message</a>
        </div>
      </div>
      <div className="wrap flex justify-center pt-14">
        <ChipWords as="p" className="justify-center font-serif text-[clamp(1.3rem,1rem+1.4vw,2.1rem)] text-ink dark:text-white"
          words={[{ w: 'Homes' }, { w: 'worth' }, { w: 'the' }, { w: 'drive', tone: 'gold' }]} cycle={['drive', 'visit', 'wait', 'move']} cycleAt={3} />
      </div>
      <div className="wrap grid gap-10 py-16 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <p className="font-serif text-3xl text-ink dark:text-white">Skyland Homes</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-secondary-600 dark:text-secondary-400">
            Skyland Homes is a portfolio demo of a property listing and appraisal platform. It isn&apos;t a real brokerage, and the listings are examples.
          </p>
        </div>
        <nav aria-label="Explore">
          <p className="kicker mb-4">Explore</p>
          <ul className="space-y-2.5 text-sm text-secondary-700 dark:text-secondary-300">
            <li><Link href="/properties" className="hover:text-primary-700 dark:hover:text-primary-300">All properties</Link></li>
            <li><Link href="/blog" className="hover:text-primary-700 dark:hover:text-primary-300">Journal</Link></li>
            <li><Link href="/faq" className="hover:text-primary-700 dark:hover:text-primary-300">FAQ</Link></li>
          </ul>
        </nav>
        <div>
          <p className="kicker mb-4">Contact</p>
          <ul className="space-y-2.5 text-sm text-secondary-700 dark:text-secondary-300">
            <li><a href="https://mcs-portfolio.vercel.app" className="hover:text-primary-700 dark:hover:text-primary-300">Built by Mark Chester Santos</a></li>
            <li><a href="mailto:chesrakzxc@gmail.com" className="hover:text-primary-700 dark:hover:text-primary-300">chesrakzxc@gmail.com</a></li>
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
        <p>© {year} Skyland Homes. A portfolio demo by Mark Chester Santos.</p>
        <p>Home page photos are licensed examples from Unsplash, not current listings.</p>
      </div>
    </footer>
  );
}
