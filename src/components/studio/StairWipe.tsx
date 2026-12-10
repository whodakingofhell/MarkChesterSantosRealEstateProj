'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/** Staircase reveal in charcoal: columns lift away left to right. CSS only, so it runs without JS.
 *  First visit per session shows a short gold loader; later navigations only replay the steps. */
export function StairWipe() {
  const pathname = usePathname();
  const mounted = useRef(false);
  const [navigated, setNavigated] = useState(false);
  useEffect(() => {
    if (mounted.current) setNavigated(true);
    mounted.current = true;
  }, [pathname]);
  if (pathname.startsWith('/dashboard')) return null;
  return (
    <div key={pathname} className="stair" data-first={navigated ? undefined : ''} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => <span key={i} style={{ ['--i' as string]: i }} />)}
      {!navigated && <div className="stair-loader"><span>Skyland</span><span>Homes</span></div>}
    </div>
  );
}

