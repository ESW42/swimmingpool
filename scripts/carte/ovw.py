import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as fs, json
from shapely import wkb
s3=fs.S3FileSystem(anonymous=True, region='us-west-2')
d=ds.dataset('overturemaps-us-west-2/release/2026-11-18.0/theme=base/type=water/', filesystem=s3, format='parquet')
B=lambda k: pc.field(('bbox',k))
f=(B('xmin')<5.12)&(B('xmax')>4.56)&(B('ymin')<43.94)&(B('ymax')>43.63)&pc.field('subtype').isin(['river','canal','lake','reservoir'])
tb=d.to_table(columns=['subtype','class','names','geometry'],filter=f)
out=[{'s':r['subtype'],'c':r['class'],'n':(r['names'] or {}).get('primary'),'g':wkb.loads(r['geometry']).__geo_interface__} for r in tb.to_pylist()]
json.dump(out,open('water.json','w'));print(len(out))
import collections;print(collections.Counter((x['s'],x['c'],x['g']['type']) for x in out).most_common(12));print(collections.Counter(x['n'] for x in out).most_common(12))
