import math, os, subprocess
from concurrent.futures import ThreadPoolExecutor
Z=12
def tx(lng):return int((lng+180)/360*2**Z)
def ty(lat):r=math.radians(lat);return int((1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**Z)
L0,L1,A0,A1=4.52,5.14,43.60,43.97
xs=range(tx(L0),tx(L1)+1);ys=range(ty(A1),ty(A0)+1)
os.makedirs('t',exist_ok=True)
def get(xy):
  x,y=xy;p=f't/{x}_{y}.png'
  if not os.path.exists(p):subprocess.run(['curl','-sf','-o',p,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'])
with ThreadPoolExecutor(8) as ex:list(ex.map(get,[(x,y) for x in xs for y in ys]))
print(len(xs),len(ys),xs[0],ys[0])
