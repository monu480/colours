from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs,urlparse
import json,re
class Node:
 def __init__(self,tag='',attrs=None,parent=None): self.tag=tag; self.attrs=dict(attrs or []); self.children=[]; self.parent=parent
 def text(self): return ''.join(c if isinstance(c,str) else c.text() for c in self.children)
 def find(self,tag=None,**attrs):
  out=[]
  for c in self.children:
   if isinstance(c,Node):
    if (tag is None or c.tag==tag) and all(c.attrs.get(k)==v for k,v in attrs.items()): out.append(c)
    out+=c.find(tag,**attrs)
  return out
class Tree(HTMLParser):
 def __init__(self,s):
  super().__init__(); self.root=Node(); self.cur=self.root; self.feed(s)
 def handle_starttag(self,t,a):
  n=Node(t,a,self.cur);self.cur.children.append(n)
  if t not in ['img','br','hr','input','link','meta','source','wbr']:self.cur=n
 def handle_endtag(self,t):
  n=self.cur
  while n.parent:
   if n.tag==t:self.cur=n.parent;break
   n=n.parent
 def handle_data(self,s):self.cur.children.append(s)
root=Path('colours-of-hope'); trees={p:Tree((root/'research'/f'{p}.html').read_text(encoding='utf-8')).root for p in ['index','about','services','gallery','who-we-help','contact']}
gallery=[]
for b in trees['gallery'].find('button'):
 if not b.attrs.get('aria-label','').startswith('Open photo:'):continue
 im=b.find('img')[0]; src=parse_qs(urlparse(im.attrs['src']).query)['url'][0].split('?')[0]
 spans=b.find('span'); ps=b.find('p'); category=spans[0].text().strip() if spans else ''; caption=ps[0].text().strip() if ps else ''
 n=len(gallery)+1
 gallery.append({'id':n,'caption':caption,'originalCategory':category,'alt':caption or category or 'Activity at Colours of Hope','source':src,'image':f'assets/images/gallery/photo-{n:03}.webp','thumbnail':f'assets/images/gallery/photo-{n:03}-small.webp'})
(root/'research'/'gallery-inventory.json').write_text(json.dumps(gallery,ensure_ascii=False,indent=2),encoding='utf-8')
for p in ['about','services','who-we-help']:
 main=trees[p].find('main')[0]
 # Preserve source hierarchy as simple semantic content for the static build.
 def clean(n):
  if isinstance(n,str):return n
  if n.tag in ['svg','path','script','style']:return ''
  inside=''.join(clean(c) for c in n.children)
  if n.tag in ['h1','h2','h3','h4','p','li','ul','blockquote','strong','em']:return '<'+n.tag+'>'+inside+'</'+n.tag+'>'
  if n.tag=='section':return '<section id="'+n.attrs.get('id','')+'">'+inside+'</section>'
  return inside
 (root/'research'/f'{p}-clean.html').write_text(clean(main),encoding='utf-8')
print('Photos:',len(gallery))
print(json.dumps(gallery[:18],ensure_ascii=False,indent=2))
