// Builds an illustrative 3D layout from a listing's own data.
// Same listing -> same layout (seeded by id). Not a real floor plan.

export type RoomKind =
  | 'living' | 'dining' | 'kitchen' | 'bedroom' | 'bath' | 'garage'
  | 'balcony' | 'lanai' | 'showroom' | 'office' | 'pantry' | 'storage';

export type TourMode = 'interior' | 'commercial' | 'plot';
export type Outlook = 'city' | 'sea' | 'garden' | 'street';
export type Finish = 'timber' | 'stone' | 'oak' | 'concrete';

export interface Room {
  id: string;
  kind: RoomKind;
  label: string;
  floor: number;
  x: number; // min x (m)
  z: number; // min z (m)
  w: number;
  d: number;
  area: number;
  exterior: { n: boolean; s: boolean; e: boolean; w: boolean };
}

export interface PlotInfo {
  w: number;
  d: number;
  seaSide: boolean;
  roadSide: boolean;
  trees: number;
  farm: boolean;
}

export interface TourStop {
  id: string;
  label: string;
  roomId?: string;
  floor: number;
  // camera position and look target (world, metres)
  pos: [number, number, number];
  target: [number, number, number];
}

export interface Layout {
  mode: TourMode;
  seed: number;
  finish: Finish;
  outlook: Outlook;
  floorsCount: number;
  floorHeight: number;
  elevation: number; // how high the unit sits (condo)
  footprint: { w: number; d: number };
  rooms: Room[];
  plot?: PlotInfo;
  glassWalls: boolean;
  privatePool: boolean;
  garden: boolean;
  stops: TourStop[];
}

export interface ListingInput {
  id: string;
  propertyType: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  floorArea?: number | null;
  lotArea?: number | null;
  carGarage?: number | null;
  city?: string;
  features: string[];
}

export function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const has = (features: string[], re: RegExp) => features.some((f) => re.test(f));

const PLOT_TYPES = new Set(['LOT_ONLY', 'FARM_LOT', 'LAND']);
const COMMERCIAL_TYPES = new Set(['COMMERCIAL', 'MIXED_USE', 'INDUSTRIAL']);
const CONDO_TYPES = new Set(['CONDOMINIUM', 'CONDO', 'APARTMENT']);

export function modeFor(l: ListingInput): TourMode {
  if (PLOT_TYPES.has(l.propertyType)) return 'plot';
  if (l.propertyType === 'BEACHFRONT' && !l.floorArea && !l.bedrooms) return 'plot';
  if (COMMERCIAL_TYPES.has(l.propertyType)) return 'commercial';
  return 'interior';
}

interface Want { kind: RoomKind; label: string; weight: number; floor: number; row: 0 | 1 }

/** Split rooms of one floor into rows and fill the footprint exactly. */
function pack(wants: Want[], W: number, D: number, floor: number, startIndex: number): Room[] {
  const rows: Want[][] = [wants.filter((r) => r.row === 0), wants.filter((r) => r.row === 1)].filter((r) => r.length);
  const total = wants.reduce((s, r) => s + r.weight, 0);
  const rooms: Room[] = [];
  let z = 0;
  let idx = startIndex;
  rows.forEach((row, ri) => {
    const rowWeight = row.reduce((s, r) => s + r.weight, 0);
    const depth = ri === rows.length - 1 ? D - z : (D * rowWeight) / total;
    let x = 0;
    row.forEach((r, ci) => {
      const w = ci === row.length - 1 ? W - x : (W * r.weight) / rowWeight;
      rooms.push({
        id: `r${idx++}`,
        kind: r.kind,
        label: r.label,
        floor,
        x, z, w, d: depth,
        area: Math.round(w * depth),
        exterior: { n: z === 0, s: ri === rows.length - 1, w: x === 0, e: ci === row.length - 1 },
      });
      x += w;
    });
    z += depth;
  });
  return rooms;
}

function numbered(kind: RoomKind, base: string, n: number, weight: number, floor: number, row: 0 | 1): Want[] {
  return Array.from({ length: n }, (_, i) => ({
    kind, label: n > 1 ? `${base} ${i + 1}` : base, weight: i === 0 && kind === 'bedroom' ? weight * 1.35 : weight, floor, row,
  }));
}

export function buildLayout(l: ListingInput): Layout {
  const seed = hashSeed(l.id);
  const rand = rng(seed);
  const mode = modeFor(l);
  const f = l.features;
  const city = (l.city || '').toLowerCase();

  const outlook: Outlook =
    l.propertyType === 'BEACHFRONT' || has(f, /beach|sea|bay|ocean/i) ? 'sea'
      : CONDO_TYPES.has(l.propertyType) || /taguig|makati|pasig|mandaluyong|bgc|ortigas/.test(city) ? 'city'
      : mode === 'commercial' ? 'street'
      : 'garden';

  const finish: Finish =
    outlook === 'sea' ? 'timber'
      : mode === 'commercial' ? 'concrete'
      : CONDO_TYPES.has(l.propertyType) || outlook === 'city' ? 'stone'
      : 'oak';

  const base = {
    seed, finish, outlook,
    floorHeight: 3,
    glassWalls: has(f, /floor-to-ceiling|glass|panoramic|view/i),
    privatePool: has(f, /pool/i) && !has(f, /pool access|amenit/i) && !CONDO_TYPES.has(l.propertyType),
    garden: has(f, /garden|landscap|lawn|yard/i),
  };

  if (mode === 'plot') {
    const area = l.lotArea || 300;
    const ratio = 1.4 + rand() * 0.4;
    const w = Math.sqrt(area / ratio);
    const d = area / w;
    const plot: PlotInfo = {
      w, d,
      seaSide: outlook === 'sea',
      roadSide: true,
      trees: has(f, /coconut|tree|mango|fruit/i) ? 9 + Math.floor(rand() * 6) : 3,
      farm: l.propertyType === 'FARM_LOT',
    };
    const stops: TourStop[] = [
      { id: 'overview', label: 'Overview', floor: 0, pos: [w * 1.25, Math.max(w, d) * 0.75, d * 1.35], target: [w / 2, 0, d / 2] },
      { id: 'road', label: 'From the road', floor: 0, pos: [w / 2, 1.7, -6], target: [w / 2, 1, d / 2] },
      { id: 'center', label: 'Middle of the lot', floor: 0, pos: [w / 2 - 2, 1.7, d / 2 - 2], target: [w / 2, 1.2, d + 10] },
    ];
    if (plot.seaSide) stops.push({ id: 'shore', label: 'Shoreline', floor: 0, pos: [w / 2, 1.7, d + 4], target: [w / 2, 1, d + 40] });
    stops.push({ id: 'corner', label: 'Back corner', floor: 0, pos: [w + 1.5, 2.2, d + 1.5], target: [w / 2, 0.5, d / 3] });
    return { ...base, mode, floorsCount: 1, elevation: 0, footprint: { w, d }, rooms: [], plot, stops };
  }

  const beds = Math.max(0, Math.min(6, l.bedrooms ?? (mode === 'interior' ? 2 : 0)));
  const baths = Math.max(1, Math.min(5, l.bathrooms ?? 1));
  const cars = Math.max(0, Math.min(3, l.carGarage ?? 0));
  const isCondo = CONDO_TYPES.has(l.propertyType);
  const area = l.floorArea || (mode === 'commercial' ? 100 : 40 + beds * 25);

  let wants: Want[] = [];
  let floorsCount = 1;

  if (mode === 'commercial') {
    wants = [
      { kind: 'showroom', label: 'Main floor', weight: 6, floor: 0, row: 0 },
      ...numbered('bath', 'Restroom', Math.min(baths, 2), 0.7, 0, 1),
      { kind: 'pantry', label: 'Pantry', weight: 1, floor: 0, row: 1 },
      { kind: 'office', label: 'Back office', weight: 1.4, floor: 0, row: 1 },
    ];
  } else if (isCondo || area < 110 || beds <= 1) {
    wants = [
      { kind: 'living', label: 'Living room', weight: 3, floor: 0, row: 0 },
      { kind: 'dining', label: 'Dining', weight: 1.4, floor: 0, row: 0 },
      { kind: 'kitchen', label: 'Kitchen', weight: 1.4, floor: 0, row: 0 },
      ...numbered('bedroom', 'Bedroom', beds, 1.9, 0, 1),
      ...numbered('bath', 'Bathroom', baths, 0.75, 0, 1),
    ];
    if (isCondo || base.glassWalls) wants.push({ kind: 'balcony', label: 'Balcony', weight: 0.8, floor: 0, row: 0 });
  } else {
    floorsCount = 2;
    const ground: Want[] = [
      { kind: 'living', label: 'Living room', weight: 3.2, floor: 0, row: 0 },
      { kind: 'dining', label: 'Dining', weight: 1.6, floor: 0, row: 0 },
      { kind: 'kitchen', label: 'Kitchen', weight: 1.7, floor: 0, row: 1 },
      { kind: 'bath', label: 'Powder room', weight: 0.5, floor: 0, row: 1 },
    ];
    if (cars > 0) ground.push({ kind: 'garage', label: cars > 1 ? `${cars}-car garage` : 'Garage', weight: 1.2 + cars * 0.9, floor: 0, row: 1 });
    if (base.garden || base.privatePool) ground.push({ kind: 'lanai', label: 'Lanai', weight: 1.1, floor: 0, row: 0 });
    const upperBaths = Math.max(1, baths - 1);
    const upper: Want[] = [
      ...numbered('bedroom', 'Bedroom', beds, 2, 1, 0),
      ...numbered('bath', 'Bathroom', upperBaths, 0.8, 1, 1),
      { kind: 'office', label: 'Family room', weight: 1.4, floor: 1, row: 1 },
    ];
    // put the master bedroom row first, the rest behind
    upper.forEach((r, i) => { if (r.kind === 'bedroom' && i >= 2) r.row = 1; });
    wants = [...ground, ...upper];
  }

  const perFloor = area / floorsCount;
  const ratio = 1.25 + rand() * 0.35;
  const W = Math.sqrt(perFloor * ratio);
  const D = perFloor / W;

  const rooms: Room[] = [];
  for (let fl = 0; fl < floorsCount; fl++) {
    rooms.push(...pack(wants.filter((r) => r.floor === fl), W, D, fl, rooms.length));
  }

  const elevation = isCondo ? 42 + Math.floor(rand() * 30) : 0;
  const eye = 1.55;
  const stops: TourStop[] = [
    {
      id: 'overview', label: 'Overview', floor: floorsCount - 1,
      pos: [W * 1.25, elevation + floorsCount * 3 + Math.max(W, D) * 0.95, D * 1.55],
      target: [W / 2, elevation + 1, D / 2],
    },
  ];
  // visiting order: public rooms, then private
  const order: RoomKind[] = ['showroom', 'living', 'dining', 'kitchen', 'lanai', 'balcony', 'garage', 'pantry', 'office', 'bedroom', 'bath'];
  const sorted = [...rooms].sort((a, b) => a.floor - b.floor || order.indexOf(a.kind) - order.indexOf(b.kind));
  for (const r of sorted) {
    if (r.kind === 'bath' && r.label !== 'Bathroom 1' && r.label !== 'Bathroom' && r.label !== 'Restroom 1' && r.label !== 'Restroom' && r.label !== 'Powder room') continue;
    const y = elevation + r.floor * base.floorHeight;
    // stand near the inner corner, look toward the far exterior corner
    const cx = r.x + r.w / 2;
    const cz = r.z + r.d / 2;
    const px = r.exterior.e ? r.x + Math.min(0.9, r.w * 0.2) : r.x + r.w - Math.min(0.9, r.w * 0.2);
    const pz = r.exterior.s ? r.z + Math.min(0.9, r.d * 0.2) : r.z + r.d - Math.min(0.9, r.d * 0.2);
    const tx = cx + (cx - px) * 0.9;
    const tz = cz + (cz - pz) * 0.9;
    stops.push({ id: r.id, label: r.label, roomId: r.id, floor: r.floor, pos: [px, y + eye, pz], target: [tx, y + 1.1, tz] });
  }

  return { ...base, mode, floorsCount, elevation, footprint: { w: W, d: D }, rooms, stops };
}
