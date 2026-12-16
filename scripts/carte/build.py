import json, math, unicodedata, numpy as np
from PIL import Image, ImageFilter
Z=12; TS=256; N=2**Z*TS
def mx(lng): return (lng+180)/360*N
def my(lat): r=math.radians(lat); return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*N
L0,L1,A0,A1=4.58,5.10,43.645,43.925
X0,X1,Y0,Y1=mx(L0),mx(L1),my(A1),my(A0)
W=1000; S=W/(X1-X0); H=round((Y1-Y0)*S)
P=lambda lng,lat:((mx(lng)-X0)*S,(my(lat)-Y0)*S)
# --- relief
tx0,ty0=2099,1489
mos=np.zeros((7*TS,8*TS))
for i in range(8):
  for j in range(7):
    a=np.asarray(Image.open(f't/{tx0+i}_{ty0+j}.png').convert('RGB')).astype(float)
    mos[j*TS:(j+1)*TS,i*TS:(i+1)*TS]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
ox,oy=tx0*TS,ty0*TS
crop=mos[int(Y0-oy):int(Y1-oy)+1,int(X0-ox):int(X1-ox)+1]
z=np.clip(crop,0,None)
# pixel size in metres at 43.8°
px_m=40075016*math.cos(math.radians(43.8))/N
gy,gx=np.gradient(z,px_m)
ex=1.7
slope=np.arctan(ex*np.hypot(gx,gy)); aspect=np.arctan2(-gx,gy)
az=math.radians(315); alt=math.radians(42)
hs=np.sin(alt)*np.cos(slope)+np.cos(alt)*np.sin(slope)*np.cos(az-aspect)
hs=np.clip(hs,0,1)
flat=np.sin(alt)
shade=np.clip(hs/flat,0,1.6)  # 1 on flat
paper=np.array([242,240,235],float)
dark=np.clip(1-shade,0,1)      # shadows
light=np.clip(shade-1,0,0.6)   # lit slopes
ink=np.array([23,82,94],float)
img=paper[None,None,:]*(1-0.55*dark[...,None])+ink[None,None,:]*0.0
img=img*(1-0.18*dark[...,None])+255*0.35*light[...,None]
# légère teinte d'altitude au-dessus de 150 m
hz=np.clip((z-120)/250,0,1)[...,None]
img=img*(1-0.10*hz)+np.array([150,140,120])*0.10*hz
im=Image.fromarray(np.clip(img,0,255).astype('uint8')).resize((2000,round(2000*H/W)),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.4))
im.save('/home/user/swimmingpool/public/img/carte-relief-alpilles.webp',quality=72,method=6)
# --- vecteurs
def norm(s): s=unicodedata.normalize('NFD',s.replace('’',"'")).encode('ascii','ignore').decode().lower(); return s.removeprefix('les ')
served={norm(n) for n in json.load(open('served.json'))}
def path(rings):
  out=[]
  for r in rings:
    pts=[P(*c) for c in r]
    sim=[pts[0]]
    for p in pts[1:]:
      if abs(p[0]-sim[-1][0])+abs(p[1]-sim[-1][1])>0.8: sim.append(p)
    out.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in sim)+'Z')
  return ''.join(out)
def bboxhit(rings):
  return any(L0-0.05<c[0]<L1+0.05 and A0-0.05<c[1]<A1+0.05 for r in rings for c in r)
communes=[]
for f in ['c13-bouches-du-rhone.geojson','c84-vaucluse.geojson','c30-gard.geojson']:
  for ft in json.load(open(f))['features']:
    g=ft['geometry']; polys=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    rings=[r for p in polys for r in p]
    if not bboxhit(rings): continue
    nm=ft['properties']['nom']
    communes.append({'n':nm,'s':norm(nm) in served,'d':path(rings)})
riv=[]
for ft in json.load(open('rivers.geojson'))['features']:
  nm=ft['properties'].get('name')
  if nm in ('Rhône','Durance'):
    g=ft['geometry']; ls=[g['coordinates']] if g['type']=='LineString' else g['coordinates']
    for l in ls:
      pts=[P(*c) for c in l if L0-0.3<c[0]<L1+0.3 and A0-0.3<c[1]<A1+0.3]
      if len(pts)>1: riv.append({'n':nm,'d':'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)})
json.dump({'W':W,'H':H,'X0':X0,'Y0':Y0,'S':S,'N':N,'communes':communes,'rivers':riv},open('/home/user/swimmingpool/src/data/zone-map.json','w'),ensure_ascii=False,separators=(',',':'))
print(W,H,len(communes),sum(c['s'] for c in communes),len(riv),im.size)
# --- routes et eau (Overture Maps, release 2026-11-18)
from shapely.geometry import shape, LineString, MultiLineString, box
from shapely.ops import linemerge, unary_union, transform as shp_tr
view=box(-20,-20,W+20,H+20)
proj=lambda g: shp_tr(lambda x,y,z=None:(tuple((mx(a)-X0)*S for a in x) if hasattr(x,'__iter__') else (mx(x)-X0)*S, tuple((my(b)-Y0)*S for b in y) if hasattr(y,'__iter__') else (my(y)-Y0)*S), g)
def d_of(g, closed=False):
  parts=[]
  geoms=getattr(g,'geoms',[g])
  for p in geoms:
    if p.is_empty: continue
    if p.geom_type=='Polygon':
      for r in [p.exterior,*p.interiors]:
        parts.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in r.coords)+'Z')
    elif p.geom_type=='LineString':
      parts.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in p.coords))
    elif hasattr(p,'geoms'): parts.append(d_of(p))
  return ''.join(parts)
roads={}
R=json.load(open('roads.json'))
for cls in ['secondary','primary','trunk','motorway']:
  ls=[proj(shape(x['g'])) for x in R if x['c']==cls]
  g=linemerge(unary_union(ls)).intersection(view).simplify(0.7)
  roads[cl if (cl:=cls) else cls]=d_of(g)
Wt=json.load(open('water.json'))
polys=[proj(shape(x['g'])) for x in Wt if x['g']['type']=='Polygon' and x['s'] in('river','lake','reservoir') ]
polys=[p for p in polys if p.area>6 or True]
wa=unary_union([p.buffer(0) for p in polys]).intersection(view).simplify(0.5)
wa=unary_union([p for p in getattr(wa,'geoms',[wa]) if p.area>4])
rl=linemerge(unary_union([proj(shape(x['g'])) for x in Wt if x['g']['type']=='LineString' and x['s']=='river'])).intersection(view).simplify(0.7)
canal=linemerge(unary_union([proj(shape(x['g'])) for x in Wt if x['g']['type']=='LineString' and x['n'] and x['n'].startswith('Canal des Alpines')])).intersection(view).simplify(0.7)
data=json.load(open('/home/user/swimmingpool/src/data/zone-map.json'))
data.update({'roads':roads,'waterArea':d_of(wa),'riverLines':d_of(rl),'canal':d_of(canal)})
data.pop('rivers',None)
json.dump(data,open('/home/user/swimmingpool/src/data/zone-map.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in roads.items()}, len(data['waterArea']), len(data['riverLines']), len(data['canal']))
# --- fond vectoriel statique
cm=data['communes']
svg=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
'<style>.c{fill:none;stroke:#0d1215;stroke-opacity:.16;stroke-width:.7}.s{fill:#17525e;fill-opacity:.075;stroke:#17525e;stroke-opacity:.42;stroke-width:.9}.w{fill:#9cc7cf}.rl{fill:none;stroke:#7fb4bf;stroke-width:1.1;stroke-linecap:round}.ca{fill:none;stroke:#6aa8b4;stroke-width:1;stroke-dasharray:3 3}.r2{fill:none;stroke:#0d1215;stroke-opacity:.17;stroke-width:.7}.r1{fill:none;stroke:#0d1215;stroke-opacity:.3;stroke-width:1.1}.rt{fill:none;stroke:#0d1215;stroke-opacity:.45;stroke-width:1.5}.rm-c{fill:none;stroke:#f2f0eb;stroke-width:4;stroke-linecap:round}.rm{fill:none;stroke:#b9652b;stroke-width:2;stroke-linecap:round}</style>',
'<path class="s" d="'+''.join(c['d'] for c in cm if c['s'])+'"/>',
'<path class="c" d="'+''.join(c['d'] for c in cm if not c['s'])+'"/>',
f'<path class="w" d="{data["waterArea"]}"/>',f'<path class="rl" d="{data["riverLines"]}"/>',f'<path class="ca" d="{data["canal"]}"/>',
f'<path class="r2" d="{roads["secondary"]}"/>',f'<path class="r1" d="{roads["primary"]}"/>',f'<path class="rt" d="{roads["trunk"]}"/>',
f'<path class="rm-c" d="{roads["motorway"]}"/>',f'<path class="rm" d="{roads["motorway"]}"/>','</svg>']
open('/home/user/swimmingpool/public/img/carte-alpilles-traits.svg','w').write(''.join(svg))
json.dump({'W':W,'H':H,'X0':X0,'Y0':Y0,'S':S,'N':N},open('/home/user/swimmingpool/src/data/zone-map.json','w'))
