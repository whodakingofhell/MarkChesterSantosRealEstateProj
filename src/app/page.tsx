import Link from 'next/link';
import { ExampleImage } from '@/components/ExampleImage';
import { HomeActions } from '@/components/HomeActions';
import { Tilt } from '@/components/Tilt';
import { Flyover3D } from '@/components/Flyover3D';
import { MAPS_KEY } from '@/lib/google-maps';
import { heroPhotos, typeTiles, styleExamples, appraisalPhoto } from '@/lib/example-photos';

const SEARCH_TYPES = [
  { value: '', label: 'Any type' },
  { value: 'HOUSE_AND_LOT', label: 'House and Lot' },
  { value: 'CONDOMINIUM', label: 'Condominium' },
  { value: 'TOWNHOUSE', label: 'Townhouse' },
  { value: 'LOT_ONLY', label: 'Lot Only' },
  { value: 'BEACHFRONT', label: 'Beachfront' },
  { value: 'FARM_LOT', label: 'Farm Lot' },
  { value: 'COMMERCIAL', label: 'Commercial' },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-white dark:bg-secondary-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Skyland Homes',
            description: 'Portfolio demo of a Philippine property listing and appraisal platform.',
            url: 'https://philippine-skyland.vercel.app',
            creator: { '@type': 'Person', name: 'Mark Chester Santos', url: 'https://mcs-portfolio.vercel.app' },
          }),
        }}
      />

      {/* Split hero */}
      <section aria-label="Featured homes" className="grid grid-cols-1 md:grid-cols-2">
        <ExampleImage photo={heroPhotos[0]} parallax={0.12} sizes="(min-width: 768px) 50vw, 100vw" priority className="aspect-[4/5] md:aspect-auto md:h-[min(78vh,760px)]" />
        <ExampleImage photo={heroPhotos[1]} parallax={0.2} sizes="(min-width: 768px) 50vw, 100vw" priority className="hidden md:block md:h-[min(78vh,760px)]" />
      </section>

      {/* Intro + search */}
      <section className="bg-secondary-50 dark:bg-secondary-950">
        <div className="wrap py-20 text-center sm:py-24">
          <h1 className="mx-auto max-w-3xl font-serif text-5xl leading-[1.05] text-ink sm:text-6xl lg:text-7xl dark:text-white">
            Find the home you&apos;ll want to stay in
          </h1>
          <p className="mx-auto mt-6 max-w-[60ch] text-base leading-relaxed text-secondary-600 sm:text-lg dark:text-secondary-300">
            Houses, condos, lots and beachfront across the Philippines, with filters that get you to a shortlist fast. This is a portfolio demo, so the listings are examples.
          </p>

          <form action="/properties" method="get" role="search" data-reveal className="mx-auto mt-10 grid max-w-3xl grid-cols-1 border border-secondary-300 bg-white text-left sm:grid-cols-[minmax(0,1fr)_minmax(0,13rem)_auto] dark:border-secondary-700 dark:bg-secondary-900">
            <label className="block border-b border-secondary-200 px-5 py-3 sm:border-b-0 sm:border-r dark:border-secondary-700">
              <span className="block text-xs text-secondary-500">Where</span>
              <input name="query" type="search" placeholder="City, province or property name" className="w-full bg-transparent py-1 text-base text-ink placeholder-secondary-400 focus:outline-none dark:text-white" />
            </label>
            <label className="block border-b border-secondary-200 px-5 py-3 sm:border-b-0 dark:border-secondary-700">
              <span className="block text-xs text-secondary-500">Type</span>
              <select name="type" defaultValue="" className="w-full bg-transparent py-1 text-base text-ink focus:outline-none dark:text-white dark:[&>option]:bg-secondary-900">
                {SEARCH_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <button type="submit" className="btn-primary min-h-[56px] sm:px-8">Search</button>
          </form>

          <div className="mt-8 flex justify-center"><HomeActions /></div>
        </div>
      </section>

      {/* Browse by type */}
      <section aria-labelledby="types-heading" className="wrap py-20 sm:py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="types-heading" data-reveal className="font-serif text-4xl text-ink sm:text-5xl dark:text-white">Browse by property type</h2>
          <Link href="/properties" className="link-underline self-start text-sm text-ink sm:self-auto dark:text-white">See all listings</Link>
        </div>
        <ul className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {typeTiles.map((t, i) => (
            <li key={t.type} data-reveal="image" style={{ ['--reveal-delay' as string]: `${i * 90}ms` }}>
              <Link href={`/properties?type=${t.type}`} className="group block">
                <Tilt>
                  <ExampleImage linkCredit={false} photo={t.photo} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-[3/4]" imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
                </Tilt>
                <h3 className="mt-4 font-serif text-2xl text-ink dark:text-white">{t.label}</h3>
                <p className="mt-1 text-sm text-secondary-600 dark:text-secondary-400">{t.line}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Style examples */}
      <section aria-labelledby="styles-heading" className="border-t border-secondary-200 bg-secondary-50 dark:border-secondary-750 dark:bg-secondary-950">
        <div className="wrap py-20 sm:py-24">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
            <h2 id="styles-heading" data-reveal className="font-serif text-4xl text-ink sm:text-5xl dark:text-white">The kind of homes we look for</h2>
            <p className="max-w-[60ch] text-secondary-600 dark:text-secondary-400">
              Tell us the feel you&apos;re after and we&apos;ll shortlist what fits your budget. These are example photos to set the mood. For real, available properties, open the listings.
            </p>
          </div>
          <ul className="mt-12 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {styleExamples.map((s, i) => (
              <li key={s.title} data-reveal="image" style={{ ['--reveal-delay' as string]: `${i * 90}ms` }}>
                <Tilt>
                  <ExampleImage photo={s.photo} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-[4/3]" />
                </Tilt>
                <h3 className="mt-4 font-serif text-2xl text-ink dark:text-white">{s.title}</h3>
                <p className="mt-1 text-sm text-secondary-600 dark:text-secondary-400">{s.note}</p>
              </li>
            ))}
          </ul>
          <div className="mt-12">
            <Link href="/properties" className="btn-primary">View current listings</Link>
          </div>
        </div>
      </section>

      {/* 3D neighborhood teaser */}
      {(
        <section aria-labelledby="flyover-teaser" className="bg-ink text-ivory dark:bg-black">
          <div className="wrap grid gap-10 py-20 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center">
            <div data-reveal>
              <h2 id="flyover-teaser" className="font-serif text-4xl leading-tight sm:text-5xl">See the neighborhood before you visit</h2>
              <p className="mt-6 max-w-[52ch] leading-relaxed text-secondary-300">
                Every listing with a map pin gets a 3D view. Circle the block, check the roads and see what&apos;s next door, right from the listing page.
              </p>
              <p className="mt-4 text-sm text-secondary-400">Example area: Bonifacio Global City, Taguig. This is not a listing.</p>
              <div className="mt-8"><Link href="/properties" className="inline-flex items-center justify-center bg-ivory px-6 py-3 text-sm font-medium tracking-wide text-ink transition-colors hover:bg-primary-200">Browse listings</Link></div>
            </div>
            <div data-reveal="image">
              <Flyover3D lat={14.5508} lng={121.0509} label="Bonifacio Global City" range={1400} className="aspect-[16/10] w-full" note={MAPS_KEY ? "Example area, not a listing. Imagery from Google." : "Example area, not a listing."} />
            </div>
          </div>
        </section>
      )}

      {/* Appraisal */}
      <section id="appraisal" aria-labelledby="appraisal-heading" className="grid grid-cols-1 lg:grid-cols-2">
        <ExampleImage photo={appraisalPhoto} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] lg:aspect-auto lg:min-h-[560px]" />
        <div className="flex items-center bg-ink text-ivory dark:bg-black">
          <div className="max-w-xl px-6 py-16 sm:px-12 lg:px-16">
            <h2 id="appraisal-heading" data-reveal className="font-serif text-4xl leading-tight sm:text-5xl">Know what it&apos;s worth before you sign</h2>
            <p className="mt-6 leading-relaxed text-secondary-300">
              Selling, buying, settling an estate or applying for a loan? The platform tracks appraisal requests from inspection to final report, so a buyer or bank gets a clear market value.
            </p>
            <dl className="mt-10 grid grid-cols-1 gap-6 border-t border-white/15 pt-8 sm:grid-cols-3">
              <div><dt className="font-serif text-xl">Residential</dt><dd className="mt-1 text-sm text-secondary-400">Houses, condos, townhouses</dd></div>
              <div><dt className="font-serif text-xl">Land</dt><dd className="mt-1 text-sm text-secondary-400">Lots, farm and beachfront</dd></div>
              <div><dt className="font-serif text-xl">Commercial</dt><dd className="mt-1 text-sm text-secondary-400">Retail, office, mixed use</dd></div>
            </dl>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <a href="mailto:chesrakzxc@gmail.com?subject=Skyland%20Homes%20demo" className="inline-flex items-center justify-center bg-ivory px-6 py-3 text-sm font-medium tracking-wide text-ink transition-colors hover:bg-primary-200">Ask about this demo</a>
              <Link href="/properties" className="inline-flex items-center justify-center border border-ivory/60 px-6 py-3 text-sm font-medium tracking-wide transition-colors hover:bg-ivory hover:text-ink">Browse listings</Link>
            </div>
          </div>
        </div>
      </section>

      {/* About the demo */}
      <section aria-labelledby="broker-heading" className="wrap grid gap-10 py-20 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <h2 id="broker-heading" data-reveal className="font-serif text-4xl text-ink sm:text-5xl dark:text-white">About this demo</h2>
        <div className="max-w-[62ch]">
          <p className="text-lg leading-relaxed text-secondary-700 dark:text-secondary-300">
            I built Skyland Homes to show a full property platform end to end: search and filters, broker profiles, deal tracking, appraisals, sign-in and a 3D neighborhood view. The listings, photos and broker profile are examples.
          </p>
          <ul className="mt-8 divide-y divide-secondary-200 border-y border-secondary-200 text-sm dark:divide-secondary-750 dark:border-secondary-750">
            <li className="flex justify-between gap-4 py-4"><span className="text-secondary-500">Built by</span><a className="text-ink hover:text-primary-700 dark:text-white" href="https://mcs-portfolio.vercel.app">Mark Chester Santos</a></li>
            <li className="flex justify-between gap-4 py-4"><span className="text-secondary-500">Email</span><a className="text-ink hover:text-primary-700 dark:text-white" href="mailto:chesrakzxc@gmail.com">chesrakzxc@gmail.com</a></li>
            <li className="flex justify-between gap-4 py-4"><span className="text-secondary-500">Stack</span><span className="text-ink dark:text-white">Next.js, TypeScript, PostgreSQL, Prisma</span></li>
          </ul>
          <div className="mt-8"><a href="mailto:chesrakzxc@gmail.com?subject=Skyland%20Homes%20demo" className="btn-primary">Send me a message</a></div>
        </div>
      </section>
    </main>
  );
}
