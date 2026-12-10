// One-time data step, approved by the site owner (runs in the Vercel build,
// removed right after). The demo broker still shows the former client's
// "Verified" badge and 4.8 / 25 reviews. Recompute from real review rows.
const { PrismaClient } = require('@prisma/client');
const PROFILE_ID = 'cmrvrkk7p0002h2pk9by3hx9u';

async function main() {
  if (!process.env.DATABASE_URL || !process.env.VERCEL) { console.log('[rating] skipped'); return; }
  const prisma = new PrismaClient();
  try {
    const agg = await prisma.review.aggregate({ where: { brokerId: PROFILE_ID }, _avg: { rating: true }, _count: true });
    await prisma.brokerProfile.update({
      where: { id: PROFILE_ID },
      data: { isVerified: false, averageRating: agg._avg.rating ?? 0, totalReviews: agg._count },
    });
    console.log(`[rating] done: reviews=${agg._count}`);
  } finally { await prisma.$disconnect(); }
}
main().catch((e) => { console.error('[rating] failed:', e.message); process.exit(1); });
