from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import re
r=Path(__file__).resolve().parents[1]/'dist'
class Check(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.refs=[]
 def handle_starttag(self,tag,attrs):
  d=dict(attrs)
  if 'id' in d:self.ids.append(d['id'])
  if tag=='img':
   assert 'alt' in d, 'Image without alt'
   assert 'width' in d and 'height' in d, 'Missing image dimensions'
  if d.get('srcset'):
   self.refs.extend(part.strip().split()[0] for part in d['srcset'].split(','))
  for k in ['href','src','poster']:
   if d.get(k):self.refs.append(d[k])
for p in r.glob('*.html'):
 text=p.read_text();c=Check();c.feed(text)
 assert len(c.ids)==len(set(c.ids)),f'Duplicate id in {p.name}'
 assert not re.search(r'nightbox|kubox|hotels.html',text,re.I),p.name
 for ref in c.refs:
  u=urlsplit(ref)
  if u.scheme or u.netloc:continue
  if not u.path:
   assert unquote(u.fragment) in c.ids, (p.name,ref)
  else:
   f=r/u.path.lstrip('/') if u.path!='/' else r/'index.html'
   assert f.is_file() or f.with_suffix('.html').is_file(),(p.name,ref)
 print(p.name,'OK')
for p in r.glob('*.css'):
 for ref in re.findall(r'url\([\'\"]?([^\)\'\"]+)',p.read_text()):
  if not urlsplit(ref).scheme:assert (r/ref).exists(),ref
assert not any('nightbox' in p.name or 'kubox' in p.name or p.name=='hotels.html' for p in r.iterdir())
print('All internal links, anchors, stylesheet assets and public exclusions passed.')
