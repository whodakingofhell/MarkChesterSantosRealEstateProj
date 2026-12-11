'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Tilt } from '@/components/Tilt';

const PROPERTY_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'LOT_ONLY', label: 'Lot Only' },
  { value: 'HOUSE_AND_LOT', label: 'House and Lot' },
  { value: 'FARM_LOT', label: 'Farm Lot' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'BEACHFRONT', label: 'Beachfront' },
  { value: 'CONDOMINIUM', label: 'Condominium' },
  { value: 'TOWNHOUSE', label: 'Townhouse' },
  { value: 'MIXED_USE', label: 'Mixed Use' },
  { value: 'INDUSTRIAL', label: 'Industrial' },
  { value: 'LAND', label: 'Land' },
  { value: 'RESIDENTIAL', label: 'Residential' },
  { value: 'CONDO', label: 'Condo' },
  { value: 'APARTMENT', label: 'Apartment' },
];

const BUDGET_RANGES = [
  { min: '', max: '', label: 'Any Budget' },
  { min: '0', max: '1000000', label: 'Under ₱1M' },
  { min: '1000000', max: '3000000', label: '₱1M - ₱3M' },
  { min: '3000000', max: '5000000', label: '₱3M - ₱5M' },
  { min: '5000000', max: '10000000', label: '₱5M - ₱10M' },
  { min: '10000000', max: '25000000', label: '₱10M - ₱25M' },
  { min: '25000000', max: '50000000', label: '₱25M - ₱50M' },
  { min: '50000000', max: '', label: 'Over ₱50M' },
];

const LOT_SIZES = [
  { min: '', max: '', label: 'Any Size' },
  { min: '0', max: '200', label: 'Under 200 sqm' },
  { min: '200', max: '500', label: '200 - 500 sqm' },
  { min: '500', max: '1000', label: '500 - 1,000 sqm' },
  { min: '1000', max: '5000', label: '1,000 - 5,000 sqm' },
  { min: '5000', max: '', label: 'Over 5,000 sqm' },
];

interface Property {
  id: string;
  title: string;
  description: string;
  propertyType: string;
  status: string;
  price: number;
  lotArea?: number;
  floorArea?: number;
  bedrooms?: number;
  bathrooms?: number;
  carGarage?: number;
  address: string;
  city: string;
  province: string;
  images: string;
  features: string;
  broker: {
    user: { name: string; email: string };
    slug: string;
  };
  createdAt: string;
}

function formatPrice(price: number): string {
  if (price >= 1000000) {
    return `₱${(price / 1000000).toFixed(price % 1000000 === 0 ? 0 : 1)}M`;
  }
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

function formatArea(area: number): string {
  return area.toLocaleString() + ' sqm';
}

function getPlaceholderImage(type: string): string {
  const label = type.replace(/_/g, ' ').replace(/[<>&"']/g, '');
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450"><rect fill="#F3F0EA" width="600" height="450"/><path d="M240 250 L300 200 L360 250 V300 H240 Z" fill="none" stroke="#A39B90" stroke-width="2"/><text fill="#5E5A52" font-family="Georgia, serif" font-size="22" x="300" y="345" text-anchor="middle">${label}</text><text fill="#776F66" font-family="system-ui" font-size="12" letter-spacing="2" x="300" y="370" text-anchor="middle">PHOTOS COMING SOON</text></svg>`)}`;
}

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [lotSizeRange, setLotSizeRange] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [ready, setReady] = useState(false);

  // Prefill from the URL so header search and type links land filtered.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get('query');
    const t = sp.get('type');
    if (q) setSearchQuery(q.slice(0, 120));
    if (t && PROPERTY_TYPES.some((x) => x.value === t)) setPropertyType(t);
    setReady(true);
  }, []);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (searchQuery) params.set('query', searchQuery);
    if (propertyType) params.set('propertyType', propertyType);
    if (bedrooms) params.set('bedrooms', bedrooms);
    if (bathrooms) params.set('bathrooms', bathrooms);
    if (city) params.set('city', city);
    if (province) params.set('province', province);
    
    const budget = BUDGET_RANGES.find(r => r.label === budgetRange);
    if (budget) {
      if (budget.min) params.set('minPrice', budget.min);
      if (budget.max) params.set('maxPrice', budget.max);
    }
    
    const lot = LOT_SIZES.find(r => r.label === lotSizeRange);
    if (lot) {
      if (lot.min) params.set('minLotArea', lot.min);
      if (lot.max) params.set('maxLotArea', lot.max);
    }
    
    params.set('limit', '50');
    
    try {
      const res = await fetch(`/api/properties?${params.toString()}`);
      const data = await res.json();
      setProperties(data.data || []);
      setTotal(data.pagination?.total || 0);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, propertyType, budgetRange, lotSizeRange, bedrooms, bathrooms, city, province]);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(fetchProperties, 250);
    return () => clearTimeout(t);
  }, [fetchProperties, ready]);

  function clearFilters() {
    setSearchQuery('');
    setPropertyType('');
    setBudgetRange('');
    setLotSizeRange('');
    setBedrooms('');
    setBathrooms('');
    setCity('');
    setProvince('');
  }

  const activeFilterCount = [propertyType, budgetRange, lotSizeRange, bedrooms, bathrooms, city, province].filter(Boolean).length;

  function getImageSrc(p: Property): string {
    try {
      const imgs = JSON.parse(p.images || '[]');
      if (imgs.length > 0 && imgs[0]) return imgs[0];
    } catch {}
    return getPlaceholderImage(p.propertyType);
  }

  function getTypeLabel(type: string): string {
    return PROPERTY_TYPES.find(t => t.value === type)?.label || type.replace(/_/g, ' ');
  }

  return (
    <main className="min-h-screen bg-secondary-50 dark:bg-secondary-900">
      <section className="bg-white dark:bg-secondary-900">
        <div className="wrap py-14 sm:py-16">
          <h1 className="font-serif text-5xl text-ink sm:text-6xl dark:text-white">
            {propertyType ? getTypeLabel(propertyType) : 'Properties for sale'}
          </h1>
          <p className="mt-4 max-w-[62ch] text-secondary-600 dark:text-secondary-400">
            {loading ? 'Loading listings across the Philippines.' : `${total} ${total === 1 ? 'property' : 'properties'} across the Philippines. Filter by type, budget, size or location.`}
          </p>
        </div>
      </section>

      <section className="sticky top-0 z-10 border-y border-secondary-200 bg-white/95 dark:border-secondary-750 dark:bg-secondary-900/95">
        <div className="wrap py-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search by name, city, or address"
              aria-label="Search properties"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field flex-grow min-w-[200px]"
            />
            <select aria-label="Property type" value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className="input-field w-auto">
              {PROPERTY_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <select aria-label="Budget" value={budgetRange} onChange={(e) => setBudgetRange(e.target.value)} className="input-field w-auto">
              {BUDGET_RANGES.map((r, i) => (
                <option key={i} value={r.label}>{r.label}</option>
              ))}
            </select>
            <button
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
              className="flex min-h-[44px] items-center gap-2 border border-secondary-300 px-4 text-sm font-medium text-ink hover:border-ink dark:border-secondary-700 dark:text-white dark:hover:border-secondary-400"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              Filters
              {activeFilterCount > 0 && (
                <span className="bg-ink text-ivory text-xs rounded-full px-2 py-0.5 dark:bg-primary-300 dark:text-ink">{activeFilterCount}</span>
              )}
            </button>
            {activeFilterCount > 0 && (
              <button onClick={clearFilters} className="min-h-[44px] text-sm text-primary-700 underline underline-offset-4 hover:text-ink dark:text-primary-300">
                Clear all
              </button>
            )}
          </div>

          {showFilters && (
            <div className="mt-4 border-t border-secondary-200 pt-4 dark:border-secondary-750">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">Lot Size</label>
                  <select value={lotSizeRange} onChange={(e) => setLotSizeRange(e.target.value)} className="input-field w-full text-sm">
                    {LOT_SIZES.map((r, i) => (
                      <option key={i} value={r.label}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">Bedrooms</label>
                  <select value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="input-field w-full text-sm">
                    <option value="">Any</option>
                    <option value="1">1+</option>
                    <option value="2">2+</option>
                    <option value="3">3+</option>
                    <option value="4">4+</option>
                    <option value="5">5+</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">Bathrooms</label>
                  <select value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} className="input-field w-full text-sm">
                    <option value="">Any</option>
                    <option value="1">1+</option>
                    <option value="2">2+</option>
                    <option value="3">3+</option>
                    <option value="4">4+</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Manila"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="input-field w-full text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">Province</label>
                  <input
                    type="text"
                    placeholder="e.g. Cavite"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="input-field w-full text-sm"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="wrap py-12">
        {loading ? (
          <div className="flex justify-center py-12">
            <p className="text-sm text-secondary-500" role="status">Loading properties</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {properties.map((property, i) => (
              <Link
                key={property.id}
                data-reveal="image"
                style={{ ['--reveal-delay' as string]: `${(i % 3) * 80}ms` }}
                href={`/properties/${property.id}`}
                className="group block"
              >
                <Tilt><div className="relative aspect-[4/3] overflow-hidden bg-secondary-100 dark:bg-secondary-800">
                  <img
                    src={getImageSrc(property)}
                    alt={property.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="bg-white/95 px-2.5 py-1 text-xs text-ink">
                      {getTypeLabel(property.propertyType)}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <span className="bg-ink/80 px-2.5 py-1 text-xs text-ivory">
                      {property.status}
                    </span>
                  </div>
                </div></Tilt>
                <div className="pt-4">
                  <h3 className="font-serif text-2xl leading-tight text-ink dark:text-white mb-1 line-clamp-1">{property.title}</h3>
                  <p className="text-secondary-500 dark:text-secondary-400 text-sm mb-2 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {property.city}, {property.province}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-secondary-500 dark:text-secondary-400 mb-3">
                    {property.lotArea && (
                      <span className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" aria-hidden="true" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                        {formatArea(property.lotArea)}
                      </span>
                    )}
                    {property.floorArea && (
                      <span className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" aria-hidden="true" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                        {formatArea(property.floorArea)}
                      </span>
                    )}
                    {property.bedrooms != null && property.bedrooms > 0 && (
                      <span className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" aria-hidden="true" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                        {property.bedrooms} Bed
                      </span>
                    )}
                    {property.bathrooms != null && property.bathrooms > 0 && (
                      <span className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" aria-hidden="true" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" /></svg>
                        {property.bathrooms} Bath
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between pt-3 border-t border-secondary-200 dark:border-secondary-750">
                    <p className="font-serif text-2xl text-ink dark:text-primary-200">{formatPrice(property.price)}</p>
                    <p className="text-xs text-secondary-500">by {property.broker.user.name}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {!loading && properties.length === 0 && (
          <div className="text-center py-16">
            <svg className="w-16 h-16 mx-auto text-secondary-300 dark:text-secondary-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <p className="font-serif text-3xl text-ink dark:text-white mb-2">No properties match yet</p>
            <p className="text-secondary-500 dark:text-secondary-400 mb-4">Try adjusting your filters or search terms</p>
            <button onClick={clearFilters} className="btn-secondary">
              Clear all filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
