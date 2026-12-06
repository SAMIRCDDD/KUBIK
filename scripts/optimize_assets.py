"""Run with Pillow and fonttools[woff]. Originals stay untouched, offline build only."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.svgLib.path import parse_path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]

def wordmark():
    # Render the existing vector glyphs, including counters, without changing type.
    mask = Image.new('1', (931*2,88*2))
    class Pen(BasePen):
        def _moveTo(self,p): self.points=[p]
        def _lineTo(self,p): self.points.append(p)
        def _qCurveToOne(self,c,end):
            start=self._getCurrentPoint()
            for step in range(1,25):
                t=step/24
                self.points.append(tuple((1-t)**2*start[i]+2*(1-t)*t*c[i]+t*t*end[i] for i in [0,1]))
        def _closePath(self):
            nonlocal mask
            contour=Image.new('1',mask.size)
            ImageDraw.Draw(contour).polygon([((x-58)*2,(y-50)*2) for x,y in self.points],fill=1)
            mask=ImageChops.logical_xor(mask,contour)
    for path in ET.parse(ROOT/'nightkub-wordmark.svg').iter('{http://www.w3.org/2000/svg}path'):
        parse_path(path.attrib['d'],Pen(None))
    result=Image.new('RGBA',mask.size,'white');result.putalpha(mask.convert('L'))
    return result.resize((620,59),Image.Resampling.LANCZOS)
for name in ['nightkub-machine', 'powerkub-compact', 'powerkub-medium', 'powerkub-large']:
    original = Image.open(ROOT / f'{name}.png')
    for width in sorted({480, min(960, original.width)}):
        resized = original.resize((width, round(original.height * width / original.width)), Image.Resampling.LANCZOS)
        resized.save(ROOT / f'{name}-{width}.webp', quality=85, method=6)
        print(f'{name}-{width}.webp: {(ROOT / f"{name}-{width}.webp").stat().st_size:,} bytes')

for path in ROOT.glob('*.ttf'):
    font = TTFont(path)
    font.flavor = 'woff2'
    font.save(path.with_suffix('.woff2'))

# Native vector favicon rendered at high resolution, then downsampled.
icon = Image.new('RGB', (512, 512), '#f7f4ef')
draw = ImageDraw.Draw(icon)
points = [(16,14),(16,50),(25,50),(25,35),(39,50),(51,50),(33,31),(50,14),(38,14),(25,28),(25,14)]
draw.polygon([(x*8,y*8) for x,y in points], fill='#f142aa')
icon.resize((180,180), Image.Resampling.LANCZOS).save(ROOT / 'apple-touch-icon.png')
icon.resize((32,32), Image.Resampling.LANCZOS).save(ROOT / 'favicon-32.png')
icon.save(ROOT / 'favicon.ico', sizes=[(16,16),(32,32),(48,48)])

# Social images are purpose-built layouts, not cropped product photographs.
for slug, title, lines, product in [
    ('kubik', 'KUBIK', ['NIGHTKUB & POWERKUB', 'Découvrez nos offres.'], None),
    ('nightkub', 'NIGHTKUB', ['Les essentiels', 'pour les lieux de nuit.'], 'nightkub-machine'),
    ('powerkub', 'POWERKUB', ['Location de batteries', 'en libre-service.'], 'powerkub-compact'),
]:
    card = Image.new('RGB', (1200,630), '#000000')
    d = ImageDraw.Draw(card)
    d.rectangle((0,0,1200,9), fill='#f142aa')
    d.text((70,58), 'KUBIK / NOS SOLUTIONS', font=ImageFont.truetype(str(ROOT/'manrope-600.ttf'),20), fill='#beb5c0')
    if slug=='nightkub':
        mark=wordmark();card.paste(mark,(70,184),mark)
    else:
        d.text((65,164), title, font=ImageFont.truetype(str(ROOT/'manrope-800.ttf'),72 if slug=='kubik' else 60), fill='#f6f4f5')
    for i, line in enumerate(lines):
        d.text((70,300+i*58), line, font=ImageFont.truetype(str(ROOT/'manrope-500.ttf'),37), fill='#f142aa' if i==0 else '#f6f4f5')
    d.text((70,550), 'kubikgroup.fr', font=ImageFont.truetype(str(ROOT/'manrope-500.ttf'),22), fill='#beb5c0')
    if product:
        photo = Image.open(ROOT/f'{product}.png').convert('RGBA')
        photo.thumbnail((370,490), Image.Resampling.LANCZOS)
        card.paste(photo,(800+(370-photo.width)//2,(630-photo.height)//2),photo)
    card.save(ROOT/f'social-{slug}.jpg', quality=88, optimize=True)
