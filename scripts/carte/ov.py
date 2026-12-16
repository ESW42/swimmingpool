import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as fs, json, time
from shapely import wkb
t=time.time()
s3=fs.S3FileSystem(anonymous=True, region='us-west-2')
d=ds.dataset('overturemaps-us-west-2/release/2026-11-18.0/theme=transportation/type=segment/', filesystem=s3, format='parquet')
print('files',len(d.files),time.time()-t)
B=lambda k: pc.field(('bbox',k))
f=(B('xmin')<5.12)&(B('xmax')>4.56)&(B('ymin')<43.94)&(B('ymax')>43.63)&(pc.field('subtype')=='road')&pc.field('class').isin(['motorway','trunk','primary','secondary'])
tb=d.to_table(columns=['class','names','geometry'],filter=f)
print(tb.num_rows,time.time()-t)
out=[{'c':r['class'],'n':(r['names'] or {}).get('primary'),'g':wkb.loads(r['geometry']).__geo_interface__} for r in tb.to_pylist()]
json.dump(out,open('roads.json','w'))
