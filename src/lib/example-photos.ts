// Licensed example photography from Unsplash (Unsplash License: free to use,
// credit appreciated). These are mood images only. They are NOT Skyland
// listings and must always render with an "Example photo" caption.

export interface ExamplePhoto {
  id: string;
  alt: string;
  photographer: string;
  handle?: string;
}

export function unsplashSrc(id: string, w = 1600) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
}

export function creditHref(p: ExamplePhoto) {
  const base = p.handle ? `https://unsplash.com/@${p.handle}` : 'https://unsplash.com';
  return `${base}?utm_source=philippine_skyland&utm_medium=referral`;
}

export const heroPhotos: [ExamplePhoto, ExamplePhoto] = [
  { id: '1613977257363-707ba9348227', alt: 'White modern villa with a swimming pool and outdoor lounge', photographer: 'John Fornander', handle: 'johnfo' },
  { id: '1757524552833-4dba4949a5b2', alt: 'Living room with a fireplace and a grand piano', photographer: 'Michael Brown', handle: 'vettexan' },
];

export const typeTiles: { type: string; label: string; line: string; photo: ExamplePhoto }[] = [
  {
    type: 'HOUSE_AND_LOT',
    label: 'House and Lot',
    line: 'Family homes with room to grow',
    photo: { id: '1505843513577-22bb7d21e455', alt: 'Modern concrete house lit at night', photographer: 'Daniel Barnes', handle: 'dannybarness' },
  },
  {
    type: 'CONDOMINIUM',
    label: 'Condominium',
    line: 'City living, close to work',
    photo: { id: '1564078516393-cf04bd966897', alt: 'Grey chaise beside a tall window in a bright condo', photographer: 'Roberto Nickson', handle: 'rpnickson' },
  },
  {
    type: 'BEACHFRONT',
    label: 'Beachfront',
    line: 'Lots and homes by the sea',
    photo: { id: '1789548517554-f9e7f00807c8', alt: 'Modern houses on a grassy hill above a sandy beach', photographer: 'Natalia Ivanjko' },
  },
  {
    type: 'COMMERCIAL',
    label: 'Commercial',
    line: 'Storefronts and income property',
    photo: { id: '1531971589569-0d9370cbe1e5', alt: 'Modern commercial building with outdoor seating at dusk', photographer: 'LYCS Architecture', handle: 'lycs' },
  },
];

export const styleExamples: { title: string; note: string; photo: ExamplePhoto }[] = [
  {
    title: 'Hillside modern',
    note: 'Clean lines, big glass, a view worth paying for.',
    photo: { id: '1613490493576-7fde63acd811', alt: 'White and wood modern house with a pool', photographer: 'Avi Werde', handle: 'aviwerde' },
  },
  {
    title: 'Glass pavilion',
    note: 'Open plan living that runs straight onto the pool deck.',
    photo: { id: '1582268611958-ebfd161ef9cf', alt: 'Glass-walled house beside a swimming pool', photographer: 'Florian Schmidinger', handle: 'fensterschmidinger' },
  },
  {
    title: 'Golden hour retreat',
    note: 'A weekend house that you end up living in.',
    photo: { id: '1544984243-ec57ea16fe25', alt: 'Pool beside a house at golden hour', photographer: 'Roberto Nickson', handle: 'rpnickson' },
  },
  {
    title: 'Garden estate',
    note: 'A wide lot, mature trees and space for family.',
    photo: { id: '1580587771525-78b9dba3b914', alt: 'White and brown modern house under a blue sky', photographer: 'Yaroslav Alekseenko', handle: 'webaliser' },
  },
];

export const appraisalPhoto: ExamplePhoto = {
  id: '1778731660397-6a66493be391',
  alt: 'Modern kitchen with an island and bar stools',
  photographer: 'Franco Debartolo',
  handle: 'francotheshooter',
};
