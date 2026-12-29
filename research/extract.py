import urllib.request, json, re, concurrent.futures
from pathlib import Path
from html.parser import HTMLParser
root=Path('colours-of-hope/research')
class Extract(HTMLParser):
 def __init__(self):
  super().__init__(); self.skip=0; self.text=[]; self.links=[]; self.images=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag in ['script','style']: self.skip+=1
  if tag in ['h1','h2','h3','h4','p','li','section','br']: self.text.append('\n')
  if tag=='a': self.links.append(a)
  if tag=='img': self.images.append(a)
 def handle_endtag(self,tag):
  if tag in ['script','style']: self.skip-=1
 def handle_data(self,data):
  if not self.skip: self.text.append(data)
def get(page):
 url='https://colours-of-hope-website.vercel.app/'+('' if page=='index' else page)
 raw=(root/(page+'.html')).read_text(encoding='utf-8')
 p=Extract(); p.feed(raw)
 obj={'url':url,'text':re.sub(r'\n\s*\n','\n',''.join(p.text)),'links':p.links,'images':p.images}
 (root/(page+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
 print('\n=== '+page+' ===\n'+obj['text']+'\nIMAGES: '+json.dumps(p.images,ensure_ascii=False))
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex: list(ex.map(get,['index','about','services','gallery','who-we-help','contact']))

