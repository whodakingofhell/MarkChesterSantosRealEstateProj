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
          return `${pick(r, ['Hi! Okay, so', 'Hey there. Alright,', 'Hello! So'])} this is the lot in ${place}. ${l.lotArea ? `It's ${l.lotArea.toLocaleString()} square meters, so roughly ${dims}.` : ''} Quick note: I drew this from the listing details, so treat the shape as a sketch, not a survey. Want to start from the road?`;
        case 'road': {
          const access = featureFor(f, /slex|road|access|highway/i);
          return `This is what you'd see pulling up${st ? ` on ${st}` : ''}. ${access ? `The listing says it's ${soft(access)}, which` : 'Road access'} matters a lot if you're planning to build. Those posts mark the corners.`;
        }
        case 'center': {
          const util = [featureFor(f, /electric/i), featureFor(f, /water/i)].filter(Boolean);
          return `Now we're standing in the middle. ${util.length ? `Good news, ${util.map((x) => soft(x!)).join(' and ')} per the listing.` : 'Bring a surveyor here before you commit, honestly.'} ${p.trees > 5 ? "And yeah, those trees stay, they're part of the charm." : ''}`;
        }
        case 'shore':
          return `${pick(r, ['Okay, this is my favorite part.', "Alright, here's the view."])} That's the water, right at the edge of the lot. ${featureFor(f, /white sand/i) ? 'White sand, like the listing says.' : ''} Imagine mornings out here.`;
        case 'corner':
          return `Last stop, the back corner. From here you can see the whole width. At ${peso(l.price)}, ${l.lotArea ? `that's about ${Math.round(l.price / l.lotArea).toLocaleString()} pesos a square meter.` : 'it is worth comparing with nearby lots.'} Want to message the broker?`;
      }
    }
    // interior / commercial overview
    const floors = layout.floorsCount > 1 ? `two floors, about ${Math.round((l.floorArea || 0) / 2)} square meters each` : `${l.floorArea ? `${l.floorArea} square meters` : 'one floor'}`;
    if (layout.mode === 'commercial') {
      return `${pick(r, ['Hi! So', 'Hello! Okay,'])} this is the space in ${place}${st ? `, along ${st}` : ''}. ${floors}, open plan. Heads-up, this is an illustrative layout from the listing details, not the actual floor plan. Shall we walk in?`;
    }
    const beds = l.bedrooms ? `${l.bedrooms} bedroom${l.bedrooms > 1 ? 's' : ''}` : 'a studio layout';
    const view = layout.outlook === 'city' && layout.elevation ? `We're up around the ${Math.round(layout.elevation / 3)}th floor here.` : '';
    return `${pick(r, ['Hi! Welcome in.', 'Hey, glad you stopped by.', 'Hello! Come on in.'])} So this is ${l.title.toLowerCase().startsWith('the') ? '' : 'the '}${l.title}. ${beds}, ${floors}. ${view} Quick heads-up, I built this layout from the listing details, so it's a guide, not the real floor plan. Where do you want to start?`;
  }

  function roomLine(room: Room, s: TourStop): string {
    const size = `about ${room.area} square meters`;
    switch (room.kind) {
      case 'living': {
        const glass = featureFor(f, /floor-to-ceiling|glass|window/i);
        const out = layout.outlook === 'city' ? 'the city' : layout.outlook === 'sea' ? 'the water' : layout.garden ? 'the garden' : 'the street';
        return `${pick(r, ['Okay, so this is the living room.', 'Alright, living room first.', 'So here we are, the living room.'])} It's ${size}. ${glass ? `See the ${soft(glass)}? That's straight from the listing, and it` : 'The light'} pulls your eye out to ${out}. ${pick(r, ["I'd put the sofa right where it is, honestly.", 'Easy room to host in.', 'Picture a slow Sunday here.'])}`;
      }
      case 'dining':
        return `Dining's right next to it, ${size}. ${pick(r, ['Six chairs fit without anyone bumping elbows.', "It's open to the living room, so nobody's stuck in a corner.", 'Good spot for long family lunches.'])}`;
      case 'kitchen': {
        const k = featureFor(f, /kitchen|modular|island|pantry/i);
        return `${pick(r, ['And here’s the kitchen.', 'Kitchen time.', 'Now, the kitchen.'])} ${k ? `The listing mentions a ${soft(k)}, so I gave it a proper island.` : `It's ${size}, enough counter for two people cooking.`} ${pick(r, ['You can keep an eye on the dining table from the stove.', 'Window over the sink, which I love.', ''])}`;
      }
      case 'garage': {
        const cars = l.carGarage || 1;
        return `This is the garage. ${cars > 1 ? `Room for ${cars} cars` : 'Room for one car'}, ${featureFor(f, /garage|parking/i) ? 'just like the listing says.' : 'plus some storage.'} ${pick(r, ['No more parking on the street.', 'Handy when it rains, right?'])}`;
      }
      case 'lanai':
        return `Out here's the lanai. ${layout.privatePool ? "And that's the pool." : layout.garden ? `${featureFor(f, /garden|landscap/i) ? cap(soft(featureFor(f, /garden|landscap/i)!)) : 'The garden'} is right there.` : ''} ${pick(r, ['Morning coffee spot, for sure.', 'This is where weekends happen.'])}`;
      case 'balcony':
        return `Step out to the balcony. ${layout.outlook === 'city' ? `That's ${place} out there.` : 'Nice breeze out here.'} ${featureFor(f, /near|walking/i) ? `${cap(soft(featureFor(f, /near|walking/i)!))}, by the way.` : ''}`;
      case 'bedroom': {
        const master = /1$/.test(room.label) || room.label === 'Bedroom';
        return master
          ? `${s.floor > 0 ? 'Upstairs now. ' : ''}${pick(r, ['This is the main bedroom,', 'Here’s the master bedroom,', 'Main bedroom,'])} ${size}. ${pick(r, ['Quiet side of the house.', 'Fits a king bed and still feels roomy.', 'Morning light comes in from this side.'])}${(l.bedrooms || 0) > 1 ? ` There are ${l.bedrooms! - 1} more bedroom${l.bedrooms! > 2 ? 's' : ''} down the hall.` : ''}`
          : `${room.label}, ${size}. ${pick(r, ['Good for a kid or a guest room.', 'Works as a home office too.', 'Plenty of closet space.'])}`;
      }
      case 'bath':
        return room.label === 'Powder room'
          ? `Quick one, the powder room. Guests won't need to go upstairs.`
          : `${room.label.startsWith('Restroom') ? 'Restrooms are here' : 'And the bathroom'}, ${size}. ${l.bathrooms && l.bathrooms > 1 ? `There are ${l.bathrooms} in total.` : ''} ${pick(r, ['Walk-in shower, glass panel.', 'Double sink, so no fighting in the morning.', 'Simple and bright.'])}`;
      case 'showroom': {
        const foot = featureFor(f, /foot traffic|frontage|visib|ground floor/i);
        return `This is the main floor, ${size}. ${foot ? `${cap(soft(foot))}, so the glass frontage really works for you.` : 'Big open floor, set it up however you like.'} ${featureFor(f, /air|\bAC\b/) ? `${cap(soft(featureFor(f, /air|\bAC\b/)!))} too.` : ''}`;
      }
      case 'pantry':
        return `Small pantry in the back. Staff can take a break without walking through the front.`;
      case 'office':
        return room.floor > 0
          ? `This is the family room upstairs, ${size}. ${pick(r, ['Movie nights.', 'Kids can play here while you work.'])}`
          : `Back office, ${size}. ${featureFor(f, /fiber|internet/i) ? `${cap(soft(featureFor(f, /fiber|internet/i)!))}, so video calls are fine.` : 'Enough for two desks.'}`;
      default:
        return `${room.label}, ${size}.`;
    }
  }
}
