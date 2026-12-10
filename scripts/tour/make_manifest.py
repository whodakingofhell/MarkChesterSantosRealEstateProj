# Collects renders + recordings into public/tour/<id>/ and writes manifest.json.
# Usage: python make_manifest.py <renderDir> <public/tour> <layouts.json> [voice]
import json, os, sys
from PIL import Image
rd, pub, lay = sys.argv[1:4]
voice = sys.argv[4] if len(sys.argv) > 4 else 'bm_george'
data = json.load(open(lay))
for key, v in data.items():
    d = os.path.join(pub, v['id']); os.makedirs(d, exist_ok=True)
    stops = {}
    mf = os.path.join(rd, f'{key}-manifest.json')
    for m in (json.load(open(mf)) if os.path.exists(mf) else []):
        src = os.path.join(rd, m['file'])
        if not os.path.exists(src): continue
        Image.open(src).convert('RGB').save(os.path.join(d, f"{m['id']}.webp"), 'WEBP', quality=82, method=6)
        stops[m['id']] = {'pano': f"{m['id']}.webp", 'heading': round(m['heading'], 4), 'pos': [round(m['pos'][0], 3), round(m['pos'][1], 3)]}
    for sid in v['narration']:
        s = stops.setdefault(sid, {})
        if os.path.exists(os.path.join(d, f'{sid}.mp3')): s['audio'] = f'{sid}.mp3'
        t = os.path.join(d, f'{sid}.txt')
        if os.path.exists(t):
            s['text'] = open(t).read(); os.remove(t)
        elif 'audio' in s:
            s['text'] = v['narration'][sid]['text']
    json.dump({'version': 1, 'voice': f'kokoro:{voice}', 'stops': stops}, open(os.path.join(d, 'manifest.json'), 'w'), indent=1)
    print(v['id'], len([s for s in stops.values() if 'pano' in s]), 'panoramas', len([s for s in stops.values() if 'audio' in s]), 'recordings')
