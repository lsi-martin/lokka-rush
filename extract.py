"""python3 extract.py map.osm > map.json (OpenStreetMap bbox 10.749,59.917,10.77,59.93)"""
import xml.etree.ElementTree as E, json,sys
r=E.parse(sys.argv[1]).getroot()
nodes={n.get('id'):(round((float(n.get('lon'))-10.76)*55900,1),round((59.924-float(n.get('lat')))*111400,1)) for n in r.findall('node')}
data=dict(roads=[],parks=[],buildings=[],paths=[])
extra=[]
for w in r.findall('way'):
 t={i.get('k'):i.get('v') for i in w.findall('tag')}
 p=[nodes[n.get('ref')] for n in w.findall('nd')]
 if w.get('id')=='142777013':
  # The two banks belong to a single long outer way of Akerselva.
  data['river']=[v for v in p if v[1]>-175]
 if w.get('id')=='112352866':
  data['blaa']=p[:-1]
  continue
 if not any(-425<x<340 and -460<y<515 for x,y in p):
  if any((340<=x<435 and -445<y<-105) or (-590<x<-175 and 185<y<635) for x,y in p):extra.append((t,p))
  continue
 if t.get('name')=='Dælenenga kunstgressbane':data['pitch']=p[:-1]
 if t.get('name')=='Grünerhallen':
  data['arena']=p[:-1]
  continue
 if t.get('highway') in 'primary secondary tertiary unclassified residential living_street pedestrian'.split() and 'tunnel' not in t:
  data['roads'].append([t.get('name','Grünerløkka'),p])
 elif p[0]==p[-1] and len(p)>3 and 'building' in t:
  data['buildings'].append([t.get('building:levels',1 if t['building'] in ('shed','garage') else 0),p[:-1]])
 elif t.get('leisure')=='park' or t.get('landuse')=='grass':data['parks'].append(p)
 elif t.get('highway') in ['footway','path'] and t.get('footway')!='sidewalk': data['paths'].append(p)
for t,p in extra:
 if t.get('highway') in ['residential','secondary','tertiary','unclassified','living_street']:
  data['roads'].append([t.get('name','Grünerløkka'),p])
 elif 'building' in t and p[0]==p[-1] and len(p)>3:
  data['buildings'].append([t.get('building:levels',4),p[:-1]])
json.dump(data,sys.stdout,separators=(',',':'))
