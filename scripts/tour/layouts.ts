// Builds the tour layout + narration for listings, for render.py and voice.mjs.
// Usage: npx tsx scripts/tour/layouts.ts <listings.json | https://site/api/properties?limit=100> <out.json> [id,id]
import fs from 'fs';
import { buildLayout } from '../../src/lib/tour/layout';
import { buildNarration } from '../../src/lib/tour/narration';

async function main() {
  const [src, out, ids] = process.argv.slice(2);
  const raw = src.startsWith('http') ? await (await fetch(src)).json() : JSON.parse(fs.readFileSync(src, 'utf8'));
  const list: any[] = Array.isArray(raw) ? raw : raw.data;
  const want = ids ? new Set(ids.split(',')) : null;
  const res: Record<string, unknown> = {};
  for (const p of list) {
    if (want && !want.has(p.id)) continue;
    const features: string[] = typeof p.features === 'string' ? JSON.parse(p.features || '[]') : p.features || [];
    const input = { ...p, features };
    const layout = buildLayout(input);
    res[p.id] = { id: p.id, features, layout, narration: buildNarration(layout, input) };
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  console.log(`${Object.keys(res).length} listing(s) -> ${out}`);
}
main();
