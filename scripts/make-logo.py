"""Original logo for "พู่กันจีน": the character 字 drawn as tapered ink-brush strokes plus a red seal.
Every stroke is hand-specified below (control points + widths), not taken from any font or other brand.
Run: python3 -I scripts/make-logo.py  -> src/ui/assets/logo-*.svg
"""
import math, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def bez(p, n=24):
    # polyline through 2 points, or quadratic bezier through 3 points
    if len(p) == 2:
        return [(p[0][0] + (p[1][0]-p[0][0])*t/n, p[0][1] + (p[1][1]-p[0][1])*t/n) for t in range(n+1)]
    (x0,y0),(x1,y1),(x2,y2) = p
    return [((1-t)**2*x0+2*(1-t)*t*x1+t*t*x2, (1-t)**2*y0+2*(1-t)*t*y1+t*t*y2) for t in [i/n for i in range(n+1)]]

def stroke(pts, w0, w1, wm=None, cap=True):
    w0, w1 = w0*1.35, w1*1.35; wm = wm*1.35 if wm else None
    line = bez(pts); n = len(line)-1; L, R = [], []
    for i,(x,y) in enumerate(line):
        a = line[max(i-1,0)]; b = line[min(i+1,n)]
        dx, dy = b[0]-a[0], b[1]-a[1]; d = math.hypot(dx,dy) or 1
        nx, ny = -dy/d, dx/d; t = i/n
        w = (w0*(1-t)+w1*t) if wm is None else (w0*(1-2*t)+wm*2*t if t<.5 else wm*(2-2*t)+w1*(2*t-1))
        L.append((x+nx*w/2, y+ny*w/2)); R.append((x-nx*w/2, y-ny*w/2))
    pts2 = L + R[::-1]
    d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x,y in pts2) + 'Z'
    e = line[-1]; s = line[0]; out = d
    if cap:  # round start so strokes look like a pressed brush tip
        out += f' M{s[0]-w0/2:.1f} {s[1]:.1f}a{w0/2:.1f} {w0/2:.1f} 0 1 0 {w0:.1f} 0a{w0/2:.1f} {w0/2:.1f} 0 1 0 {-w0:.1f} 0Z'
    return out

STROKES = [
    stroke([(50,9),(51,14),(49,21)], 7, 2.5, 8),                      # dot on top
    stroke([(23,31),(21,45)], 6, 2.5),                                # left short vertical
    stroke([(20,30),(50,28.5),(81,30)], 6.5, 5, 7),                   # long horizontal
    stroke([(80,29),(81,36),(79,44)], 6, 2.2),                        # right vertical, tapered
    stroke([(30,53),(48,51.5),(68,53)], 6, 5, 6.5),                   # horizontal of the lower part
    stroke([(68,53),(58,60),(44,67)], 5.5, 1.8, 5),                   # falling-left stroke
    stroke([(50,56),(51,72),(50,86)], 7, 4.5, 6),                     # vertical
    stroke([(50,86),(46,87.5),(40,81)], 4.5, 1.5),                    # hook
    stroke([(15,71),(50,69),(87,70)], 6.5, 2.2, 6),                   # bottom horizontal
]
GLYPH = ''.join(STROKES)
SEAL = '<rect x="73" y="75" width="17" height="17" rx="3" fill="{red}"/><path d="M78.5 81.5q3-2.5 5.5 0q-1 3.5-3.2 5.2q-1-2.8-2.3-5.2z" fill="{paper}"/>'

def svg(bg, ink, red, seal_ink, rx=22, title='พู่กันจีน'):
    rxa = ' rx="%s"' % rx if rx else ''
    bgel = ('<rect width="100" height="100"%s fill="%s" stroke="%s" stroke-width="1.2"/>' % (rxa, bg, '#CFC4AE' if bg == '#FAF6EE' else '#3A342C')) if rx else ('<rect width="100" height="100" fill="%s"/>' % bg) if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="{title}">'
            f'<title>{title}</title>{bgel}<g transform="translate(5 3) scale(.9)"><path d="{GLYPH}" fill="{ink}" fill-rule="nonzero"/>'
            + SEAL.format(red=red, paper=seal_ink) + '</g></svg>')

out = os.path.join(ROOT, 'src/ui/assets'); os.makedirs(out, exist_ok=True)
files = {
  'logo-color.svg': svg('#FAF6EE', '#1F1B16', '#B3261E', '#FAF6EE'),
  'logo-mono.svg': svg(None, '#1F1B16', '#1F1B16', '#FFFFFF'),
  'logo-dark.svg': svg('#1F1B16', '#F3EDE1', '#E5604F', '#1F1B16'),
  'logo-icon-maskable.svg': svg('#FAF6EE', '#1F1B16', '#B3261E', '#FAF6EE', rx=0),
}
for n, t in files.items(): open(os.path.join(out, n), 'w', encoding='utf-8').write(t)
print({n: len(t) for n, t in files.items()})
