import { ExampleImage } from './ExampleImage';
import { heroPhotos } from '@/lib/example-photos';

/** Photo half for auth pages. Hidden on small screens. */
export function AuthPhoto() {
  return (
    <div className="relative hidden lg:block">
      <ExampleImage photo={heroPhotos[0]} sizes="50vw" className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-ink/50 to-transparent p-10 text-ivory">
        <p className="font-serif text-3xl">Philippine Skyland</p>
        <p className="mt-1 text-sm text-ivory/80">Brokerage and appraisal</p>
      </div>
    </div>
  );
}
