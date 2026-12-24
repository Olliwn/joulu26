"""Build real terrain at 15 m near Ylläs and a coarser Copernicus horizon."""
from pathlib import Path
import math,sys,requests
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import rasterio as rio
from rasterio.warp import reproject,Resampling
from affine import Affine
from scipy.ndimage import map_coordinates
from pyproj import Transformer
from base64 import b64encode
import gzip
cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
out=Path('data')
out.mkdir(exist_ok=True)
def get(url,name):
    path=cache/name
    if not path.exists():
        for attempt in range(3):
            try:
                q=requests.get(url,timeout=65,headers={'User-Agent':'Joulu26 (https://github.com/Olliwn/joulu26)'})
                q.raise_for_status()
                if q.content[:2] not in (b'MM',b'II'):raise ValueError(q.text[:200])
                path.write_bytes(q.content)
                break
            except Exception:
                if attempt==2:raise
    return path

def tile(pos):
    e,n=pos
    url='https://paituli.csc.fi/geoserver/paituli/wcs?service=WCS&request=GetCoverage&version=2.0.1&coverageId=paituli__mml_korkeusmalli_10m_2019'
    return get(url+f'&subset=E({e},{e+10000})&subset=N({n},{n+10000})&format=image/tiff',f'nls-{e}-{n}.tif')
def globe(pos):
    x,y=pos
    key=f'Copernicus_DSM_COG_30_N{y}_00_E{x:03}_00_DEM'
    return get(f'https://copernicus-dem-90m.s3.amazonaws.com/{key}/{key}.tif',key+'.tif')

def encode(name,a):
    assert np.all(np.isfinite(a)) and a.min()>-50 and a.max()<2000,(a.min(),a.max())
    print(name,a.min(),a.max(),a.shape,flush=True)
    a=np.round((a-200)*4).astype('<i2')
    a[:,1:]=np.diff(a,axis=1)
    content=b64encode(gzip.compress(a.tobytes(),compresslevel=9,mtime=0)).decode()
    (out/(name+'.js')).write_text("export default '"+content+"'\n")

# Pixel centres at exactly 2 game metre intervals in the inner grid.
grid=Affine.translation(385100,7503900)*Affine.rotation(-32)*Affine.scale(7.5,-7.5)
def build():
    coords=[(x,y) for x in range(365000,405000,10000) for y in range(7484000,7524000,10000)]
    with ThreadPoolExecutor(3) as pool: tiles=list(pool.map(tile,coords))
    raw=np.zeros((4000,4000),dtype=np.float32)
    for file,(e,n) in zip(tiles,coords):
        x=(e-365000)//10;y=(7514000-n)//10
        with rio.open(file) as f:raw[y:y+1000,x:x+1000]=f.read(1)
    z,x=np.mgrid[-2112:2113:2,-1152:1153:2]
    e,n=grid*(x,z)
    near=map_coordinates(raw,[(7524000-n)/10-.5,(e-365000)/10-.5],order=1)
    encode('terrain',near)
    # 2 km apron just outside the map blends to a regional model. Sample in
    # unrotated ETRS space to avoid downloading irrelevant corners.
    z,x=np.mgrid[-13056:13057:32,-13056:13057:32]
    lon,lat=Transformer.from_crs(3067,4326,always_xy=True).transform(385100+7.5*x,7503900-7.5*z)
    far=np.zeros_like(x,dtype=np.float32)
    bins=sorted(set(zip(np.floor(lon).astype(int).flat,np.floor(lat).astype(int).flat)))
    with ThreadPoolExecutor(3) as pool:
        for file,(i,j) in zip(pool.map(globe,bins),bins):
            ix=(np.floor(lon)==i)&(np.floor(lat)==j)
            with rio.open(file) as f:
                col,row=(~f.transform)*(lon[ix],lat[ix])
                far[ix]=map_coordinates(f.read(1),[row-.5,col-.5],order=1,mode='nearest')
    encode('horizon',far)
if __name__=='__main__':build()
