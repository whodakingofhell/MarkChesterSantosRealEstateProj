import { TagPile, type Token } from './TagPile';

const TYPES: [string, string][] = [
  ['HOUSE_AND_LOT', 'House and Lot'], ['CONDOMINIUM', 'Condominium'], ['TOWNHOUSE', 'Townhouse'], ['LOT_ONLY', 'Lot Only'],
  ['BEACHFRONT', 'Beachfront'], ['FARM_LOT', 'Farm Lot'], ['COMMERCIAL', 'Commercial'],
];
const PLACES = ['Taguig', 'Makati', 'Quezon City', 'Pasig', 'Cavite', 'Laguna', 'Batangas', 'Pampanga', 'Cebu', 'Iloilo', 'Bohol', 'Davao', 'Cagayan de Oro', 'Baguio', 'Tagaytay', 'Palawan'];
const ISLANDS = ['Luzon', 'Visayas', 'Mindanao'];

/** Search starting points as a physics pile. Each place pill runs a search; type tags filter by type. */
export function AreaPile() {
  const tokens: Token[] = [
    ...ISLANDS.flatMap((x) => [0, 1, 2].map((n) => ({ id: `i-${x}-${n}`, label: x.slice(0, 3), kind: 'disc' as const }))),
    ...TYPES.map(([v, l]) => ({ id: `t-${v}`, label: l, kind: 'tag' as const, href: `/properties?type=${v}` })),
    ...PLACES.map((p) => ({ id: `p-${p}`, label: p, kind: 'pill' as const, href: `/properties?query=${encodeURIComponent(p)}` })),
  ];
  return (
    <section aria-labelledby="pile-h" className="border-t border-secondary-200 bg-secondary-50 dark:border-secondary-750 dark:bg-secondary-950">
      <div className="wrap pt-20">
        <h2 id="pile-h" className="max-w-2xl font-serif text-4xl text-ink sm:text-5xl dark:text-white">Start the search anywhere</h2>
        <p className="mt-4 max-w-[58ch] text-secondary-600 dark:text-secondary-400">Places and property types, all in one heap. Drag them around, or click one to search it. Results depend on what&apos;s listed right now.</p>
      </div>
      <TagPile tokens={tokens} label="Search starting points" />
    </section>
  );
}
