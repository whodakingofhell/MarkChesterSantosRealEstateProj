'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';

export function HomeActions() {
  const { status } = useSession();
  const loggedIn = status === 'authenticated';
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link href="/properties" className="btn-primary">Browse properties</Link>
      {loggedIn ? (
        <Link href="/dashboard" className="btn-secondary">Go to dashboard</Link>
      ) : (
        <Link href="/#appraisal" className="btn-secondary">Book an appraisal</Link>
      )}
    </div>
  );
}
