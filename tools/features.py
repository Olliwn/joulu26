"""Project OSM geometries, cut to the playable area and node the lane network."""
from pathlib import Path
import sys,json,collections
import numpy as np
from pyproj import Transformer
from shapely import LineString,Polygon,Point,box,get_parts,STRtree,union_all
from rasterio.features import rasterize
from elevation import grid,out,cache,gzip,b64encode
project=Transformer.from_crs(4326,3067,always_xy=True)
def coords(p):
    lon,lat=zip(*p)
    x,z=(~grid)*project.transform(np.array(lon),np.array(lat))
    return list(zip(x,z))
def pair(p):
    return [round(v,1) for v in p]
def label(name,p,kind):
    x,z=pair(p)
    return dict(name=name,x=x,z=z,kind=kind)
region=box(-1066,-2000,1066,2000)
features=[json.loads(line) for line in (cache/'local.ndjson').open()]
homept=Point(coords([(24.1544948,67.6053112)])[0])
home=label('Jounin Kauppa',homept.coords[0],'home')
shop=homept.buffer(36)
tracks=[];lanes=[];kinds=[];lakes=[];cabins=[];pois={}
for ref,t,p in features:
    name=t.get('name','')
    parent=t.get('parent',{})
    if len(p)==1:
        pois[ref]=coords(p)[0]
        continue
    if len(p)<2: continue
    pts=coords(p)
    line=LineString(pts)
    if not line.intersects(region):continue
    if line.is_ring:
        poly=Polygon(pts).buffer(0)
        if poly.is_empty:continue
        center=poly.centroid.coords[0]
        pois[ref]=center
        if 'building' in t:
            if poly.area>0.84 and region.contains(poly.centroid) and t['building'] not in ['roof','shed','garage','garages','sauna']:
                cabins.append(pair(center))
            continue
        if t.get('natural',parent.get('natural'))=='water':
            if poly.area>5:lakes.append(poly)
            continue
    piste=t.get('piste:type',parent.get('piste:type',''))
    road=t.get('highway','')
    if 'nordic' in piste or (parent.get('route')=='piste' and 'latulenkki' in parent.get('name','').lower()):kind='trail'
    elif 'downhill' in piste and t.get('area')!='yes':kind='slope'
    elif t.get('aerialway') in ('chair_lift','drag_lift','gondola','mixed_lift','cable_car','t-bar','platter'):kind='lift'
    elif road in ('primary','secondary','tertiary','unclassified','residential','living_street','trunk','primary_link','secondary_link') or (road=='service' and name):kind='road'
    else:continue
    data=dict(name=parent.get('name') or name,kind=kind,lit=t.get('lit')=='yes' or t.get('piste:lit')=='yes' or 'valaistu' in name.lower())
    for part in get_parts(line.intersection(region).difference(shop)):
        if part.length<.22:continue
        part=part.simplify(.39)
        if kind in ('lift','slope'):
            if part.length>6:tracks.append(dict(**data,points=list(map(pair,part.coords))))
        else:lanes.append(part);kinds.append(data)
# Keep a clear central driveway instead of miniature service roads through the shop.
for sign in [-1,1]:
    start=Point(homept.x,homept.y+sign*36)
    entrance=[(homept.x,homept.y),(start.x,start.y)]
    for lane in list(lanes):
        v=lane.interpolate(lane.project(homept))
        if v.distance(homept)<36.4 and (v.y-homept.y)*sign>0:
            lanes.append(LineString([entrance[-1],v]));kinds.append(dict(kind='link',name='',lit=False))
    lanes.append(LineString(entrance));kinds.append(dict(kind='link',name='',lit=False))
tree=STRtree(lanes)
for seg in get_parts(union_all(lanes)):
    if seg.length<.12:continue
    data=kinds[tree.nearest(seg.interpolate(.5,normalized=True))]
    pts=list(map(pair,seg.coords))
    if pts[0]!=pts[-1] or len(pts)>2:tracks.append(dict(**data,points=pts))
def poi(name,ref,kind='village'):
    return label(name,pois[ref],kind)
places=[poi('Äkäslompolo',166716870),poi('Helukka',8315287650),poi('Kaulavaara',600396752),poi('Ylläsjärvi',290347569),poi('Kellokas',320856651,'place'),poi('Kotamaja',401288567,'place'),poi('Äkäslompolo',25610513,'lake'),poi('Ylläsjärvi',26491419,'lake'),poi('Kesänkijärvi',26496685,'lake'),poi('Pyhäjärvi',792929217,'lake'),poi('Latvamaja',321177313,'place'),poi('Ylläs North',4099476469,'place'),poi('Ylläs South',6270905623,'place')]
peaks=[poi(n,i,'peak') for n,i in [('Kuertunturi',824557694),('Kukastunturi',643349788),('Pyhätunturi',4031641108),('Aakenustunturi',2232225661),('Lainiotunturi',4031641105),('Kesänkitunturi',4031641104),('Yllästunturi',4031641109)]]
# World-aligned one metre per texel lake mask, also used by the forest and atlas.
from affine import Affine
water=rasterize([(l.difference(shop),1) for l in lakes],out_shape=(4096,2304),transform=Affine.translation(-1152,-2048),dtype='uint8')
recipients=[
    ('Village Christmas', [('Kaulavaara',600396752),('Lakeside lodge',407703843),('Helukka',868124677),('Helukka laavu',1284465055),('Navettagalleria',652720891)]),
    ('Forest Express',[('Kellokas',320856651),('Varkaankurun kota',1203017307),('Kesänkijärvi',1167792073),('Latvamaja',321177313),('Tahkokurun kota',1167791934)]),
    ('Across the Fell',[('Ylläs North',4099476469),('Lastenmaan kota',905324950),('Ojanlatva',1167791825),('Ylläs South',6270905623),('Länsiraja',4132717992),('Ylläsjärvi',290347569)]),
    ('Northern Lights',[('Kukas cabin',8315287650),('Kutujärvi',408278947),('Kotamaja',401288567),('Hangaskuru',797820612),('Karhukota',646741392)]),
    ('Wilderness Christmas',[('Pyhäjärven tupa',1167791919),('Niritsankota',1818339460),('Aakenustupa',1202340785),('Tammitupa',409756729),('Villenkämppä',841486060)])]
rounds=[]
for name,drops in recipients:
    stops=[poi(n,i,'landmark' if n in ['Kellokas','Ylläs North','Ylläs South'] else 'cabin' if n in ['Kaulavaara','Lakeside lodge','Helukka','Kukas cabin','Navettagalleria','Ylläsjärvi'] else 'hut') for n,i in drops]
    rounds.append(dict(name=name,stops=stops))
rounds.append(dict(name='Seven Fells Challenge',stops=peaks))
path=out/'features.js'
payload=dict(rounds=rounds,home=home,places=places,peaks=peaks,cabins=cabins,tracks=tracks,water=b64encode(gzip.compress(water.tobytes(),mtime=0)).decode())
path.write_text('export default '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+'\n')
print('cabins',len(cabins),'lakes',len(lakes),'lanes',collections.Counter(t['kind'] for t in tracks))
for kind in ['trail','road','link']:
    print(kind,'km',round(sum(LineString(t['points']).length for t in tracks if t['kind']==kind)*.0075,1))
