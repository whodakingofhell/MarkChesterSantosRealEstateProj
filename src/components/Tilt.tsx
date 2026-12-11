import { ReactNode } from 'react';

/** Card wrapper for the shared tilt + cursor spotlight (see studio/TiltSpotlight). */
export function Tilt({ children, className = '' }: { children: ReactNode; max?: number; className?: string }) {
  return (
    <div data-tilt className={className}>
      {children}
    </div>
  );
}
