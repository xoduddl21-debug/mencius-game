import json,struct,sys
for f in sys.argv[1:]:
  b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n])
  print('==',f,len(b),'nodes',len(g['nodes']),'skins',len(g.get('skins',[])),'ext',g.get('extensionsUsed'))
  print(' imgs',[(i.get('mimeType'),g['bufferViews'][i['bufferView']]['byteLength']) for i in g.get('images',[])])
  for m in g['meshes']:
    for p in m['primitives']:
      a=g['accessors'][p['attributes']['POSITION']];print(' tris',g['accessors'][p['indices']]['count']//3 if 'indices' in p else a['count']//3,a['min'],a['max'],list(p['attributes']))
  for a in g.get('animations',[]):
    print(' anim',a.get('name'),len(a['channels']),max(g['accessors'][s['input']]['max'][0] for s in a['samplers']))
  if g.get('skins'): print(' joints',[(g['nodes'][j]['name'],[round(x,2) for x in g['nodes'][j].get('rotation',[0,0,0,1])]) for j in g['skins'][0]['joints']]); print(' roots',[ (g['nodes'][i].get('name'),g['nodes'][i].get('scale'),g['nodes'][i].get('rotation')) for i in g['scenes'][0]['nodes']])
