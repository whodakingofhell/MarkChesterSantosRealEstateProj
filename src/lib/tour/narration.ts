// What the guide says at each stop. Written to be spoken: short sentences,
// contractions, real numbers from the listing. Picks phrasing by seed so two
// listings never read the same.
import type { Layout, Room, TourStop, ListingInput } from './layout';
import { rng } from './layout';

export interface Line {
  text: string;
  /** suggested next stops (ids) the guide offers as buttons */
  suggest: string[];
}

export interface NarrationInput extends ListingInput {
  title: string;
  address: string;
  province?: string;
  price: number;
}

const pick = <T,>(r: () => number, arr: T[]): T => arr[Math.floor(r() * arr.length) % arr.length];

function peso(n: number) {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)} million pesos`;
  }
  return `${n.toLocaleString('en-PH')} pesos`;
}

/** sentence-case a feature label but keep acronyms (AC, SLEX) */
function soft(x: string) {
  return x.split(' ').map((w) => (/^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase())).join(' ');
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

function featureFor(features: string[], re: RegExp) {
  return features.find((f) => re.test(f));
}

function street(address: string) {
  const first = address.split(',')[0]?.trim();
  return first && first.length < 40 ? first.replace(/^\d+\s+/, '') : '';
}

export function buildNarration(layout: Layout, l: NarrationInput): Record<string, Line> {
  const r = rng(layout.seed ^ 0x9e3779b9);
  const f = l.features;
  const rooms = new Map(layout.rooms.map((x) => [x.id, x]));
  const st = street(l.address);
  const place = l.city || l.province || 'the area';
  const out: Record<string, Line> = {};
  const stops = layout.stops;
  const nextOf = (i: number) => stops.slice(i + 1, i + 3).map((s) => s.id);

  stops.forEach((s, i) => {
    const room = s.roomId ? rooms.get(s.roomId) : undefined;
    out[s.id] = { text: room ? roomLine(room, s) : stopLine(s), suggest: nextOf(i) };
  });
  return out;

  function stopLine(s: TourStop): string {
    if (layout.mode === 'plot' && layout.plot) {
      const p = layout.plot;
      const dims = `${Math.round(p.w)} by ${Math.round(p.d)} meters`;
      switch (s.id) {
        case 'overview':
          return `${pick(r, ['Good day, and welcome.', 'Welcome.', 'Good day.'])} This is the lot in ${place}. ${l.lotArea ? `${l.lotArea.toLocaleString()} square meters, roughly ${dims}.` : ''} A word of caution: these views are an illustration built from the listing details, not a survey or photographs. Shall we begin at the road?`;
        case 'road': {
          const access = featureFor(f, /slex|road|access|highway/i);
          return `This is the approach${st ? ` from ${st}` : ''}. ${access ? `The listing notes it is ${soft(access)}, which` : 'Road access'} matters a great deal if you intend to build. The posts mark the corners.`;
        }
        case 'center': {
          const util = [featureFor(f, /electric/i) && 'electricity', featureFor(f, /water/i) && 'a water source'].filter(Boolean);
          return `We are now at the middle of the lot. ${util.length ? `According to the listing, ${util.join(' and ')} ${util.length > 1 ? 'are' : 'is'} available.` : 'I would bring a surveyor here before committing.'} ${p.trees > 5 ? 'The trees, I am told, are part of the charm.' : ''}`;
        }
        case 'shore':
          return `${pick(r, ['And here is the view.', 'Now, the shoreline.'])} The water sits right at the edge of the lot. ${featureFor(f, /white sand/i) ? 'White sand, as the listing promises.' : ''} Mornings here would be rather pleasant.`;
        case 'corner':
          return `Finally, the far corner, where you can take in the full width. At ${peso(l.price)}, ${l.lotArea ? `that comes to about ${Math.round(l.price / l.lotArea).toLocaleString()} pesos a square meter.` : 'it is worth comparing with nearby lots.'} Shall I put you in touch with the broker?`;
      }
    }
    const floors = layout.floorsCount > 1 ? `two floors, about ${Math.round((l.floorArea || 0) / 2)} square meters each` : `${l.floorArea ? `${l.floorArea} square meters` : 'a single floor'}`;
    const caution = 'A word of caution: these rooms are an illustration built from the listing details, not photographs of the property.';
    if (layout.mode === 'commercial') {
      return `${pick(r, ['Good day, and welcome.', 'Welcome.'])} This is the space in ${place}${st ? `, on ${st}` : ''}. ${floors}, open plan. ${caution} Shall we step inside?`;
    }
    const beds = l.bedrooms ? `${l.bedrooms} bedroom${l.bedrooms > 1 ? 's' : ''}` : 'a studio layout';
    const view = layout.outlook === 'city' && layout.elevation ? `We are roughly ${Math.round(layout.elevation / 3)} floors up.` : '';
    return `${pick(r, ['Good day, and welcome.', 'Welcome. Do come in.', 'Good day.'])} This is ${l.title.toLowerCase().startsWith('the') ? '' : 'the '}${l.title}. ${beds}, ${floors}. ${view} ${caution} Where would you like to begin?`;
  }

  function roomLine(room: Room, s: TourStop): string {
    const size = `about ${room.area} square meters`;
    switch (room.kind) {
      case 'living': {
        const glass = featureFor(f, /floor-to-ceiling|glass|window/i);
        const out = layout.outlook === 'sea' ? 'the water' : layout.garden ? 'the garden' : layout.outlook === 'city' ? 'the city' : 'the street';
        return `${pick(r, ['This is the living room,', 'We begin in the living room,', 'The living room,'])} ${size}. ${glass ? `The ${soft(glass)} come straight from the listing, and they` : 'The light'} draw the eye out to ${out}. ${pick(r, ['A comfortable room for entertaining.', 'Rather good for a quiet Sunday.', 'Plenty of room for guests.'])}`;
      }
      case 'dining':
        return `The dining room, ${size}, open to the living area. ${pick(r, ['Six can dine without bumping elbows.', 'Well suited to long family lunches.', 'Nobody is tucked away in a corner here.'])}`;
      case 'kitchen': {
        const k = featureFor(f, /kitchen|modular|island|pantry/i);
        const island = room.d > 4.2 && room.w > 3.6;
        return `${pick(r, ['And the kitchen,', 'Now, the kitchen,'])} ${size}. ${k ? `The listing mentions a ${soft(k)}.` : ''} ${island ? 'There is room for an island, so two can cook at once.' : 'A sensible run of counter along the wall.'}`;
      }
      case 'garage': {
        const cars = l.carGarage || 1;
        return `The garage. ${cars > 1 ? `Room for ${cars} cars` : 'Room for one car'}, ${featureFor(f, /garage|parking/i) ? 'as the listing states.' : 'with a little storage.'} ${pick(r, ['Most welcome in the rainy season.', 'No more parking on the street.'])}`;
      }
      case 'lanai':
        return `This is the lanai. ${layout.privatePool ? 'And the pool beside it.' : layout.garden ? `${featureFor(f, /garden|landscap/i) ? `The ${soft(featureFor(f, /garden|landscap/i)!)}` : 'The garden'} is just beyond.` : ''} ${pick(r, ['An ideal spot for morning coffee.', 'Weekends would be spent out here, I suspect.'])}`;
      case 'balcony':
        return `The balcony. ${layout.outlook === 'city' ? `That is ${place} before you.` : 'A pleasant breeze out here.'}`;
      case 'bedroom': {
        const master = /1$/.test(room.label) || room.label === 'Bedroom';
        return master
          ? `${s.floor > 0 ? 'Upstairs now. ' : ''}${pick(r, ['This is the main bedroom,', 'The principal bedroom,'])} ${size}. ${pick(r, ['It sits on the quieter side of the house.', 'A king bed fits with room to spare.'])}${(l.bedrooms || 0) > 1 ? ` There ${l.bedrooms! > 2 ? 'are' : 'is'} ${l.bedrooms! - 1} more bedroom${l.bedrooms! > 2 ? 's' : ''} along the hall.` : ''}`
          : `${room.label}, ${size}. ${pick(r, ['Well suited to a guest or a child.', 'It could serve as a home office just as well.', 'A calm, simple room.'])}`;
      }
      case 'bath':
        return room.label === 'Powder room'
          ? 'The powder room, so guests needn\'t go upstairs.'
          : `${room.label.startsWith('Restroom') ? 'The restrooms' : 'The bathroom'}, ${size}. ${l.bathrooms && l.bathrooms > 1 ? `There are ${l.bathrooms} in total.` : ''} ${room.label.startsWith('Restroom') ? 'Kept simple and easy to clean.' : pick(r, ['A walk-in shower behind a glass panel.', 'Bright and simple.'])}`;
      case 'showroom': {
        const foot = featureFor(f, /foot traffic|frontage|visib|ground floor/i);
        return `The main floor, ${size}. ${foot ? `${cap(soft(foot))}, so the glass frontage works hard for you.` : 'A generous open floor to arrange as you wish.'} ${featureFor(f, /air|\bAC\b/) ? `${cap(soft(featureFor(f, /air|\bAC\b/)!))} as well.` : ''}`;
      }
      case 'pantry':
        return 'A small pantry at the back, so staff can take a break away from the front.';
      case 'office':
        return room.floor > 0
          ? `The family room upstairs, ${size}, set up here as a study. ${pick(r, ['Quiet enough for proper work.', 'A good room for reading.'])}`
          : `The back office, ${size}. ${featureFor(f, /fiber|internet/i) ? `${cap(soft(featureFor(f, /fiber|internet/i)!))}, so video calls are no trouble.` : 'Enough for two desks.'}`;
      default:
        return `${room.label}, ${size}.`;
    }
  }
}
