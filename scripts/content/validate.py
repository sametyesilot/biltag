"""content/areas/*.json dosyalarını PROJE.md sözleşmesine göre doğrular. Kullanım: python3 scripts/content/validate.py [dosya...]"""
import json, sys, glob
AREAS={'room','kitchen','transit','school','library','cafe','pizzeria','market','gym','pharmacy'}
RAR={'common','rare','epic','legendary'}; LV={'A1','A2','B1','B2'}
EFF={'tokenBoost','extraTime','dailyHint','streakShield'}
def check(path):
    e=[]; d=json.load(open(path)); A=d.get('id')
    for k in ['id','name','nameEn','timeOfDay','tokenName','baseModel','slots','items','vocabulary','phrases','scenarios']:
        if k not in d: e.append(f'eksik alan: {k}')
    if A not in AREAS: e.append(f'geçersiz id {A}')
    if d.get('baseModel')!=f'/models/areas/{A}/base.glb': e.append('baseModel yolu yanlış')
    cats=set(); sids=set()
    for s in d.get('slots',[]):
        sids.add(s['id']); cats|=set(s['accepts'])
        if len(s['position'])!=3: e.append(f"slot {s['id']} position")
    ids=set()
    for it in d.get('items',[]):
        i=it['id']; ids.add(i)
        if it['areaId']!=A: e.append(f'{i} areaId')
        if it['model']!=f'/models/items/{A}/{i}.glb': e.append(f'{i} model yolu')
        if it['rarity'] not in RAR: e.append(f'{i} rarity')
        if it['category'] not in cats: e.append(f"{i} kategorisi '{it['category']}' hiçbir slota uymuyor")
        if 'effect' in it and it['effect']['type'] not in EFF: e.append(f'{i} effect')
    ne=sum('effect' in it for it in d['items'])
    if not (20<=len(d['items'])<=24): e.append(f"eşya sayısı {len(d['items'])}")
    if ne>3: e.append(f'işlevsel eşya fazla: {ne}')
    if sum(it['rarity']=='legendary' for it in d['items'])!=2: e.append('tam 2 legendary olmalı')
    for it in d['items']:
        if it['rarity']=='legendary' and 'unlock' not in it: e.append(f"{it['id']} legendary unlock yok")
    for v in d['vocabulary']:
        if v.get('itemId') and v['itemId'] not in ids: e.append(f"vocab itemId {v['itemId']} yok")
    if len(d['vocabulary'])<20: e.append(f"kelime az: {len(d['vocabulary'])}")
    if len(d['phrases'])<8: e.append(f"kalıp az: {len(d['phrases'])}")
    if len(d['scenarios'])!=3: e.append('3 senaryo olmalı')
    for sc in d['scenarios']:
        if sc['areaId']!=A or sc['level'] not in LV: e.append(f"{sc['id']} areaId/level")
        types=[t['type'] for t in sc['tasks']]
        if 'dialogue' not in types: e.append(f"{sc['id']} dialogue yok")
        for t in sc['tasks']:
            if 'reward' not in t: e.append(f"{sc['id']} reward eksik")
            if t['type'] in('choice','listening') and not (0<=t['answer']<len(t['options'])): e.append(f"{sc['id']} answer index")
            if t['type']=='objectName' and t['itemId'] not in ids: e.append(f"{sc['id']} objectName itemId {t['itemId']}")
            if t['type']=='fillBlank' and '___' not in t['sentence']: e.append(f"{sc['id']} fillBlank ___ yok")
            if t['type']=='dialogue':
                for st in t.get('script',[]):
                    if sum(c['correct'] for c in st['choices'])!=1: e.append(f"{sc['id']} diyalog adımında tam 1 doğru olmalı")
                if len(t.get('script',[]))<3: e.append(f"{sc['id']} diyalog en az 3 adım")
    return e
files=sys.argv[1:] or [f for f in sorted(glob.glob('content/areas/*.json')) if not f.endswith('_mock.json')]
bad=0
for f in files:
    try: errs=check(f)
    except Exception as x: errs=[f'çöktü: {x!r}']
    print(('OK  ' if not errs else 'HATA')+' '+f); [print('   -',x) for x in errs]; bad+=bool(errs)
sys.exit(1 if bad else 0)
