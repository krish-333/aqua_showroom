import pathlib, json, urllib.request, struct
root=pathlib.Path(__file__).resolve().parents[1]
models=root/'public/models';models.mkdir(exist_ok=True)
for p in json.loads((root/'lib/products.json').read_text()):
 url='https://cdn.mint.gg/owned-artifacts/'+p['hash']
 req=urllib.request.Request(url,headers={'User-Agent':'AquaShowroom/1.0'})
 with urllib.request.urlopen(req,timeout=90) as r: data=r.read(10000000)
 assert len(data)>100 and data[:4]==b'glTF' and struct.unpack_from('<I',data,8)[0]==len(data),p['id']
 (models/(p['id']+'.glb')).write_bytes(data)
 print(p['id'],len(data))
