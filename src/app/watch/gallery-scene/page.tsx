import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'The Skyland gallery, in 3D',
  description: 'The 3D loop behind the Skyland home page: a gold key turning on a marble and navy plinth in an arched gallery. Made in Blender for this site.',
  alternates: { canonical: '/watch/gallery-scene' },
};

/** The home page background loop on its own page. It appears on the home page and nowhere else. */
export default function GalleryScene() {
  return (
    <div className="wrap py-12 sm:py-16">
      <Link href="/" className="text-sm text-secondary-600 underline underline-offset-4 dark:text-secondary-300">Back to home</Link>
      <h1 className="mt-4 font-serif text-4xl text-ink sm:text-5xl dark:text-white">The Skyland gallery, in 3D</h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {(['light', 'dark'] as const).map((t) => (
          <figure key={t}>
            <video poster={`/3d/bground-${t}.jpg`} controls playsInline muted loop preload="metadata" className="aspect-video w-full bg-secondary-900 object-cover" aria-label={`The Skyland gallery, 3D loop, ${t} version`}>
              <source src={`/3d/bground-${t}.webm`} type="video/webm" />
              <source src={`/3d/bground-${t}.mp4`} type="video/mp4" />
            </video>
            <figcaption className="mt-2 text-sm text-secondary-600 dark:text-secondary-300">{t === 'light' ? 'Light theme version' : 'Dark theme version'}</figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-6 max-w-[60ch] text-secondary-600 dark:text-secondary-300">3D loop made in Blender for this site. It sets the mood for the home page and isn&apos;t a property for sale.</p>
    </div>
  );
}
