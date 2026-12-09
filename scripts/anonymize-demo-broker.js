// One-time data step (runs during the Vercel build, then gets removed).
// Turns the former client's broker account into an anonymous demo broker:
// keeps the listings, strips personal details, disables login. Idempotent.
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const USER_ID = 'cmrvrkjz00000h2pkh5y12lgy';

async function main() {
  if (!process.env.DATABASE_URL || !process.env.VERCEL) {
    console.log('[anonymize] skipped (no Vercel database)');
    return;
  }
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({
      where: { id: USER_ID },
      include: { brokerProfile: true, appraiserProfile: true },
    });
    if (!user) { console.log('[anonymize] user not found, nothing to do'); return; }

    const lockedHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);
    await prisma.user.update({
      where: { id: USER_ID },
      data: {
        name: 'Demo Broker',
        email: 'demo-broker@example.invalid',
        passwordHash: lockedHash,
        isActive: false,
        emailVerificationToken: null,
        emailChangeToken: null,
        pendingEmail: null,
      },
    });

    const profileData = {
      bio: 'Example broker profile for the Skyland Homes portfolio demo. Listings shown here are examples.',
      photo: null,
      socialMedia: JSON.stringify({}),
      contactInfo: JSON.stringify({}),
    };
    if (user.brokerProfile) {
      await prisma.brokerProfile.update({
        where: { id: user.brokerProfile.id },
        data: { ...profileData, slug: 'demo-broker', licenseNumber: 'DEMO-BROKER-0001', licenseExpiry: new Date('2099-12-31') },
      });
    }
    if (user.appraiserProfile) {
      await prisma.appraiserProfile.update({
        where: { id: user.appraiserProfile.id },
        data: { ...profileData, slug: 'demo-appraiser', licenseNumber: 'DEMO-APPRAISER-0001', licenseExpiry: new Date('2099-12-31') },
      });
    }
    const listings = user.brokerProfile
      ? await prisma.property.count({ where: { brokerId: user.brokerProfile.id } })
      : 0;
    console.log(`[anonymize] done: broker=${!!user.brokerProfile} appraiser=${!!user.appraiserProfile} listings kept=${listings}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => { console.error('[anonymize] failed:', e.message); process.exit(1); });
