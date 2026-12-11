import { MetadataRoute } from 'next';
import { getAllBlogPosts } from '@/lib/blog';
import { prisma } from '@/lib/prisma';

const BASE_URL = 'https://philippine-skyland.vercel.app';

// Rebuilt at most once an hour so new listings show up without a redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${BASE_URL}/properties`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE_URL}/blog`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE_URL}/faq`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/watch/gallery-scene`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${BASE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${BASE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
  ];

  for (const post of getAllBlogPosts()) {
    pages.push({ url: `${BASE_URL}/blog/${post.slug}`, lastModified: new Date(post.date), changeFrequency: 'monthly', priority: 0.6 });
  }

  // Auth pages are left out on purpose: robots.txt blocks /auth/, and a sitemap
  // must not list URLs that robots.txt blocks.
  try {
    const listings = await prisma.property.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 5000,
    });
    for (const p of listings) {
      pages.push({ url: `${BASE_URL}/properties/${p.id}`, lastModified: p.updatedAt, changeFrequency: 'weekly', priority: 0.8 });
    }
  } catch {
    // Database unreachable at build time: ship the static pages rather than fail the build.
  }

  return pages;
}
