'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ExampleImage } from '@/components/ExampleImage';
import { typeTiles } from '@/lib/example-photos';

const GROUPS: { id: string; label: string; types: string[] | null }[] = [
  { id: 'all', label: 'All', types: null },
  { id: 'home', label: 'Homes', types: ['HOUSE_AND_LOT', 'CONDOMINIUM'] },
  { id: 'sea', label: 'By the sea', types: ['BEACHFRONT'] },
  { id: 'biz', label: 'Business', types: ['COMMERCIAL'] },
];

/** Browse-by-type as a filmstrip. Filters replay a stepped reveal across the strip. */
export function TypeStrip() {
  const [g, setG] = useState('all');
  const list = useMemo(() => {
    const t = GROUPS.find((x) => x.id === g)!.types;
    return t ? typeTiles.filter((x) => t.includes(x.type)) : typeTiles;
  }, [g]);
  return (
    <section aria-labelledby="types-heading" className="wrap py-20 sm:py-24">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_12rem]">
        <div>
          <h2 id="types-heading" className="font-serif text-4xl text-ink sm:text-5xl dark:text-white">
            Browse by property type <sup className="font-sans text-base text-secondary-500">({list.length})</sup>
          </h2>
          <Link href="/properties" className="link-underline mt-4 inline-block text-sm text-ink dark:text-white">See all listings</Link>
        </div>
        <div role="group" aria-label="Filter property types" className="flex flex-wrap gap-1.5 lg:flex-col lg:items-start">
          {GROUPS.map((x) => (
            <button key={x.id} type="button" className="fchip" aria-pressed={g === x.id} onClick={() => setG(x.id)}>{x.label}</button>
          ))}
        </div>
      </div>
      <ul key={g} className="strip mt-10">
        {list.map((t, i) => (
          <li key={t.type} style={{ ['--i' as string]: i }}>
            <Link href={`/properties?type=${t.type}`} className="group block">
              <div className="overflow-hidden">
                <ExampleImage linkCredit={false} photo={t.photo} sizes="(min-width: 1024px) 25vw, 70vw" className="aspect-[3/4]" imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.05]" />
              </div>
              <h3 className="mt-4 font-serif text-2xl text-ink dark:text-white">{t.label}</h3>
              <p className="mt-1 text-sm text-secondary-600 dark:text-secondary-400">{t.line}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
