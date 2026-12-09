import Image from 'next/image';
import { ExamplePhoto, creditHref, unsplashSrc } from '@/lib/example-photos';

interface Props {
  photo: ExamplePhoto;
  sizes: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  captionPosition?: 'left' | 'right';
  /** Set false when the image sits inside another link (no nested anchors). */
  linkCredit?: boolean;
  /** Parallax speed (e.g. 0.12). Adds a slow zoom too. */
  parallax?: number;
}

/** Licensed example photo with a permanent "Example photo" credit caption. */
export function ExampleImage({ photo, sizes, priority, className = '', imgClassName = '', captionPosition = 'left', linkCredit = true, parallax }: Props) {
  return (
    <figure
      className={`relative overflow-hidden bg-secondary-200 dark:bg-secondary-800 ${className}`}
      data-parallax={parallax ? String(parallax) : undefined}
    >
      {parallax ? (
        <div data-parallax-layer className="slow-zoom absolute inset-x-0 -inset-y-[10%]">
          <Image src={unsplashSrc(photo.id)} alt={photo.alt} fill sizes={sizes} priority={priority} className={`object-cover ${imgClassName}`} />
        </div>
      ) : (
        <Image src={unsplashSrc(photo.id)} alt={photo.alt} fill sizes={sizes} priority={priority} className={`object-cover ${imgClassName}`} />
      )}
      <figcaption
        className={`absolute bottom-2 ${captionPosition === 'left' ? 'left-2' : 'right-2'} z-10 bg-ink/70 px-2 py-1 text-[11px] leading-none text-ivory`}
      >
        Example photo by{' '}
        {linkCredit ? (
          <a href={creditHref(photo)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary-200">
            {photo.photographer}
          </a>
        ) : (
          photo.photographer
        )}
        , Unsplash
      </figcaption>
    </figure>
  );
}
