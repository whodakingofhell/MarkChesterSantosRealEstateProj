import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const p = await prisma.property.findUnique({
      where: { id },
      select: { title: true, city: true, province: true, description: true },
    });
    if (!p) return { title: 'Property not found', robots: { index: false } };
    return {
      title: `${p.title}, ${p.city}`,
      description: p.description.slice(0, 155),
      alternates: { canonical: `/properties/${id}` },
    };
  } catch {
    return { title: 'Property' };
  }
}

export default function PropertyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
