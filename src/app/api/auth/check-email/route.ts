import { NextRequest, NextResponse } from 'next/server';
import { compare } from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { authLimiter } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// Pre-login status check. It only reports account state (unverified, locked)
// when the caller already knows the password, so it can't be used to find out
// which emails are registered.
export async function POST(request: NextRequest) {
  const rateLimited = await authLimiter(request);
  if (rateLimited) return rateLimited;

  try {
    const { email, password } = await request.json();

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return NextResponse.json({ exists: false });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: {
        passwordHash: true,
        isEmailVerified: true,
        lockedUntil: true,
      },
    });

    if (!user || !user.passwordHash || !(await compare(password, user.passwordHash))) {
      return NextResponse.json({ exists: false });
    }

    return NextResponse.json({
      exists: true,
      isEmailVerified: user.isEmailVerified,
      isLocked: user.lockedUntil ? user.lockedUntil > new Date() : false,
    });
  } catch {
    return NextResponse.json({ exists: false });
  }
}
