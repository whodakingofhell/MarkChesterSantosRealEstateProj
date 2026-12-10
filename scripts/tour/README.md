# Listing tours: renders + narration

Each listing page has a "Step inside" tour. If `public/tour/<listingId>/manifest.json`
exists, the tour shows photo-real 360° room renders with a recorded guide voice.
Otherwise it falls back to the live 3D layout with captions only.

## Make a tour for new listings

```bash
# all listings from the live API (or pass a JSON file of listings), optional id filter
scripts/tour/make-tour.sh "https://philippine-skyland.vercel.app/api/properties?limit=100" <id,id>
```

What it does:

1. `fetch_assets.py` downloads CC0 materials, furniture and skies from Poly Haven.
2. `layouts.ts` builds the same layout and script the site uses (`src/lib/tour`).
3. `render.py` builds each room in Blender (bpy, Cycles) and renders one
   equirectangular panorama per stop (latitude -60° to 50°, default 3072 px wide, 32 samples).
   Plan on about 5 minutes per room on a 4-core CPU.
4. `voice.mjs` records every line with Kokoro (`bm_george`, a British male voice), runs locally on CPU.
5. `make_manifest.py` writes WebP panoramas, MP3s and `manifest.json` into `public/tour/<id>/`.

Commit `public/tour/<id>/` and push. Behind a proxy, Node needs `NODE_USE_ENV_PROXY=1`.

The renders are illustrations built from listing details, not photos of the property,
and the site labels them that way. Re-run for a listing after its rooms or features change,
so the recording matches the captions (captions come from the manifest when audio exists).
