import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Properties for sale in the Philippines',
  description: 'Houses, condos, lots, beachfront and commercial property across the Philippines, shown as examples in a portfolio demo. Filter by type, budget, size and location.',
  alternates: { canonical: '/properties' },
};

export default function PropertiesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
