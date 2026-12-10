import json, os, sys, urllib.request, concurrent.futures as cf
o=urllib.request.build_opener(); o.addheaders=[('User-Agent','skyland-tour-render/1.0')]; urllib.request.install_opener(o)
A=os.environ.get('TOUR_ASSETS','/tmp/tour/assets')
def get(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst)>0: return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    urllib.request.urlretrieve(url, dst)
def files(id): return json.load(urllib.request.urlopen(f'https://api.polyhaven.com/files/{id}'))
jobs=[]
# CC0 assets from polyhaven.com used by render.py
MODELS='modern_coffee_table_01,modern_arm_chair_01,mid_century_lounge_chair,coffee_table_round_01,side_table_01,potted_plant_01,potted_plant_02,potted_plant_04,modern_ceiling_lamp_01,ceramic_vase_01,ceramic_vase_03,dining_chair_02,bar_chair_round_01,metal_office_desk,island_tree_01,island_tree_02,island_tree_03,outdoor_table_chair_set_01,shrub_01,gallinera_table'
TEXS='marble_01,smooth_concrete_floor,laminate_floor_02,wood_floor,long_white_tiles,garage_floor,plank_flooring_04,plastered_wall_04,kitchen_wood,sand_02,wood_planks,wood_table_001'
HDRIS='canary_wharf,potsdamer_platz,spiaggia_di_mondello'
models=(sys.argv[1] if len(sys.argv)>1 else MODELS).split(',')
texs=(sys.argv[2] if len(sys.argv)>2 else TEXS).split(',')
hdris=(sys.argv[3] if len(sys.argv)>3 else HDRIS).split(',')
models=[m for m in models if m]; texs=[t for t in texs if t]; hdris=[h for h in hdris if h]
for m in models:
    ff=files(m)
    if 'gltf' not in ff: print('no gltf',m,list(ff)); continue
    f=ff['gltf']['1k']['gltf']
    jobs.append((f['url'], f'{A}/models/{m}/{m}.gltf'))
    for rel,v in f['include'].items(): jobs.append((v['url'], f'{A}/models/{m}/{rel}'))
for t in texs:
    f=files(t)
    for key,name in [('Diffuse','diff'),('Rough','rough'),('nor_gl','nor')]:
        if key in f: jobs.append((f[key]['2k']['jpg']['url'], f'{A}/tex/{t}/{name}.jpg'))
for h in hdris:
    f=files(h)['hdri']['4k']['hdr']; jobs.append((f['url'], f'{A}/hdri/{h}.hdr'))
with cf.ThreadPoolExecutor(12) as ex:
    for r in ex.map(lambda j: get(*j), jobs): pass
print('done', len(jobs))
