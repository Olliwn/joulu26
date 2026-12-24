"""Prepare a small OSM feature cache from the Finnish PBF, no network at game time."""
from pathlib import Path
import json,osmium,sys,requests

cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
pbf=cache/'finland.osm.pbf'
if not pbf.exists():
    url='https://download.geofabrik.de/europe/finland/finland-latest.osm.pbf'
    with requests.get(url,stream=True,timeout=100) as r, (cache/'finland.part').open('wb') as out:
        r.raise_for_status()
        for chunk in r.iter_content(1024*1024):
            out.write(chunk)
    (cache/'finland.part').rename(pbf)

def inside(p):
    return p.valid() and 67.37<p.lat<67.86 and 23.72<p.lon<24.92

# Include the member ways of the big lakes, even when only the relation has tags.
relations={}
for r in osmium.FileProcessor(pbf,osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter('water','natural','piste:type','route')):
    if r.tags.get('name') in ('Äkäslompolo','Kesänkijärvi','Ylläsjärvi','Pyhäjärvi','Luosujärvi','Kuerjärvi','Äkäsjärvi','Tunturijärvi','Kukasjärvi','Aakenusjärvi') or r.tags.get('route')=='piste' and r.tags.get('piste:type')!='downhill':
        for m in r.members:
            if m.type=='w' and m.role!='inner': relations[m.ref]=dict(r.tags)

print('Relations indexed',len(relations),flush=True)
fp=osmium.FileProcessor(pbf,osmium.osm.NODE|osmium.osm.WAY).with_locations('sparse_file_array')
count=0
with (cache/'local.ndjson').open('w') as out:
    # Unlabelled ways can form the outlines of multipolygon lakes.
    fp.with_filter(osmium.filter.EmptyTagFilter())
    seen=set()
    for item in fp:
        if item.is_node():
            if not inside(item.location) or 'name' not in item.tags:continue
            points=[[item.lon,item.lat]]
        else:
            if not item.nodes or not inside(item.nodes[0].location):continue
            points=[[n.lon,n.lat] for n in item.nodes if n.location.valid()]
        tags=dict(item.tags)
        if item.is_way() and item.id in relations:
            tags['parent']=relations[item.id]
            seen.add(item.id)
        print(json.dumps([item.id,tags,points],ensure_ascii=False),file=out)
        count+=1
    print(count,'local features')

missing=[i for i,t in relations.items() if i not in seen and t.get('natural')=='water']
if missing:
    extra=osmium.FileProcessor(pbf,osmium.osm.NODE|osmium.osm.WAY).with_locations('sparse_file_array').with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.IdFilter(missing))
    with (cache/'local.ndjson').open('a') as out:
        for way in extra:
            if way.nodes and inside(way.nodes[0].location):
                print(json.dumps([way.id,{'parent':relations[way.id]},[[n.lon,n.lat] for n in way.nodes if n.location.valid()]],ensure_ascii=False),file=out)
