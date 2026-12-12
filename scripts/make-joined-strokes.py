"""Tracing templates of the joined forms (initial, medial, final) — task A13b.

Usage (from the repository root):
    python3 scripts/make-joined-strokes.py          # writes assets/strokes/{initial,medial,final}.json

Same method as the isolated templates (A13): each joined form of Noto Naskh Arabic
(assets/fonts, OFL 1.1) is drawn in a 1000 x 1000 image (font size 800, baseline y = 580,
centred, joined with ZWJ so the shaping engine picks the initial / medial / final glyph),
reduced to its skeleton (scikit-image), and each stroke follows the skeleton (shortest path)
through WAYPOINTS chosen by hand below: they set the writing order and direction. Dots are
the centres of the small separate shapes, right to left, the top one of three dots last.
The polyline is simplified (Douglas-Peucker) and written in 0..1 coordinates, the same frame
as assets/strokes/isolated.json. Only the simplified centre line is kept, never the outlines.

Conventions (« à valider » by Mehdi):
- initial: start like the isolated letter, end at the join on the left (baseline);
- medial and final: start at the join on the right, where the pen arrives from the previous
  letter; a loop (fa, qaf, sad, ta, mim, waw…) is drawn like the isolated letter: along the
  bottom to the left, up, over the top to the right, down, then along the bottom again;
- a tall stem met on the way (alif, lam, kaf, dal, ra, the tooth of ba…) is climbed and
  then come down again on the same line (no lift);
- the bar of ta (ط) and the top of the medial kaf are a second stroke, dots and the small
  sign of the final kaf come last.

Requires: Pillow with libraqm, numpy, scipy, scikit-image, networkx.
"""
import json
import re
import sys
from pathlib import Path

import networkx as nx
import numpy as np
from PIL import Image, ImageDraw, ImageFont, features
from scipy import ndimage
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / 'assets' / 'fonts' / 'NotoNaskhArabic_400Regular.ttf'
SIZE = 1000
ZWJ = '‍'
FORMS = ('initial', 'medial', 'final')

# Waypoints per letter and form: a list of strokes, each a list of (x, y) points in 0..1.
# The stroke follows the skeleton from one waypoint to the next. 'sign' = the small separate
# shape of the final kaf (traced from its top). Dots are added automatically after.
W = {
    'initial': {
        'ba': [[(0.539, 0.281), (0.408, 0.551)]],
        'jim': [[(0.312, 0.402), (0.45, 0.335), (0.575, 0.448), (0.27, 0.549)]],
        'sin': [[(0.691, 0.309), (0.575, 0.384), (0.386, 0.436), (0.251, 0.555)]],
        'sad': [[(0.375, 0.505), (0.6, 0.31), (0.735, 0.43), (0.5, 0.545), (0.37, 0.528), (0.334, 0.427), (0.201, 0.554)]],
        'taa': [[(0.335, 0.54), (0.375, 0.425), (0.6, 0.3), (0.72, 0.43), (0.5, 0.55), (0.26, 0.549)],
                [(0.356, 0.045), (0.375, 0.42)]],
        'ayn': [[(0.581, 0.338), (0.48, 0.315), (0.385, 0.37), (0.43, 0.53), (0.666, 0.474), (0.43, 0.535), (0.323, 0.549)]],
        'fa': [[(0.595, 0.395), (0.405, 0.36), (0.49, 0.252), (0.585, 0.32), (0.6, 0.48), (0.356, 0.549)]],
        'kaf': [[(0.636, 0.07), (0.34, 0.24), (0.58, 0.46), (0.358, 0.549)]],
        'lam': [[(0.515, 0.043), (0.431, 0.553)]],
        'mim': [[(0.425, 0.49), (0.54, 0.345), (0.61, 0.52), (0.5, 0.535), (0.42, 0.508), (0.327, 0.561)]],
        'haa': [[(0.429, 0.235), (0.64, 0.45), (0.6, 0.555), (0.47, 0.51), (0.51, 0.38), (0.455, 0.262), (0.355, 0.4), (0.41, 0.505), (0.316, 0.551)]],
    },
    'medial': {
        'ba': [[(0.611, 0.557), (0.559, 0.404), (0.398, 0.554)]],
        'jim': [[(0.753, 0.551), (0.578, 0.448), (0.45, 0.335), (0.301, 0.398), (0.45, 0.335), (0.578, 0.448), (0.258, 0.549)]],
        'sin': [[(0.761, 0.559), (0.715, 0.377), (0.573, 0.384), (0.384, 0.436), (0.249, 0.555)]],
        'sad': [[(0.806, 0.558), (0.71, 0.505), (0.5, 0.545), (0.37, 0.528), (0.6, 0.31), (0.74, 0.42), (0.71, 0.505), (0.5, 0.545), (0.37, 0.528), (0.337, 0.427), (0.204, 0.554)]],
        'taa': [[(0.747, 0.559), (0.665, 0.505), (0.5, 0.55), (0.345, 0.54), (0.385, 0.425), (0.6, 0.3), (0.71, 0.43), (0.665, 0.505), (0.5, 0.55), (0.272, 0.549)],
                [(0.366, 0.048), (0.385, 0.42)]],
        'ayn': [[(0.654, 0.554), (0.51, 0.5), (0.59, 0.42), (0.5, 0.31), (0.405, 0.36), (0.49, 0.5), (0.354, 0.551)]],
        'fa': [[(0.641, 0.551), (0.58, 0.525), (0.43, 0.525), (0.4, 0.42), (0.5, 0.33), (0.6, 0.42), (0.58, 0.525), (0.43, 0.525), (0.367, 0.549)]],
        'kaf': [[(0.68, 0.562), (0.56, 0.5), (0.34, 0.549)],
                [(0.645, 0.068), (0.34, 0.24), (0.565, 0.475)]],
        'lam': [[(0.595, 0.562), (0.509, 0.046), (0.421, 0.55)]],
        'mim': [[(0.663, 0.562), (0.6, 0.525), (0.42, 0.51), (0.4, 0.45), (0.53, 0.34), (0.58, 0.45), (0.6, 0.525), (0.42, 0.51), (0.352, 0.552)]],
        'haa': [[(0.636, 0.55), (0.52, 0.548), (0.41, 0.548), (0.43, 0.4), (0.561, 0.267), (0.58, 0.42), (0.52, 0.548), (0.58, 0.552), (0.62, 0.65), (0.5, 0.72), (0.42, 0.65), (0.41, 0.556), (0.374, 0.548)]],
    },
    'final': {
        'alif': [[(0.595, 0.557), (0.513, 0.043)]],
        'ba': [[(0.821, 0.557), (0.758, 0.413), (0.5, 0.548), (0.265, 0.358)]],
        'jim': [[(0.754, 0.552), (0.575, 0.43), (0.45, 0.32), (0.301, 0.381), (0.45, 0.32), (0.575, 0.43), (0.35, 0.65), (0.55, 0.77), (0.68, 0.716)]],
        'dal': [[(0.687, 0.563), (0.54, 0.262), (0.351, 0.491)]],
        'ra': [[(0.658, 0.56), (0.545, 0.307), (0.335, 0.676)]],
        'sin': [[(0.901, 0.559), (0.852, 0.378), (0.714, 0.383), (0.49, 0.4), (0.3, 0.75), (0.19, 0.542)]],
        'sad': [[(0.937, 0.563), (0.84, 0.505), (0.65, 0.545), (0.505, 0.53), (0.6, 0.4), (0.75, 0.33), (0.87, 0.43), (0.84, 0.505), (0.65, 0.545), (0.505, 0.53), (0.457, 0.4), (0.3, 0.75), (0.157, 0.542)]],
        'taa': [[(0.805, 0.559), (0.715, 0.505), (0.5, 0.55), (0.36, 0.54), (0.41, 0.42), (0.6, 0.33), (0.74, 0.43), (0.715, 0.505), (0.5, 0.55), (0.232, 0.5)],
                [(0.398, 0.046), (0.41, 0.42)]],
        'ayn': [[(0.672, 0.549), (0.53, 0.505), (0.6, 0.42), (0.5, 0.3), (0.41, 0.36), (0.51, 0.5), (0.42, 0.62), (0.55, 0.77), (0.735, 0.73)]],
        'fa': [[(0.811, 0.549), (0.71, 0.52), (0.62, 0.52), (0.58, 0.42), (0.68, 0.3), (0.76, 0.42), (0.71, 0.52), (0.62, 0.52), (0.4, 0.545), (0.265, 0.357)]],
        'qaf': [[(0.739, 0.549), (0.69, 0.548), (0.5, 0.535), (0.47, 0.43), (0.57, 0.34), (0.685, 0.5), (0.65, 0.7), (0.45, 0.755), (0.33, 0.54)]],
        'kaf': [[(0.788, 0.557), (0.69, 0.505), (0.705, 0.046), (0.69, 0.505), (0.5, 0.55), (0.296, 0.405)], 'sign'],
        'lam': [[(0.734, 0.561), (0.665, 0.55), (0.634, 0.046), (0.665, 0.55), (0.45, 0.755), (0.345, 0.54)]],
        'mim': [[(0.71, 0.562), (0.655, 0.54), (0.5, 0.5), (0.47, 0.4), (0.56, 0.33), (0.64, 0.45), (0.655, 0.54), (0.5, 0.5), (0.47, 0.4), (0.37, 0.47), (0.39, 0.8)]],
        'nun': [[(0.733, 0.564), (0.663, 0.399), (0.5, 0.755), (0.35, 0.54)]],
        'haa': [[(0.676, 0.561), (0.585, 0.3), (0.38, 0.44), (0.5, 0.51), (0.585, 0.47)]],
        'waw': [[(0.668, 0.549), (0.63, 0.548), (0.45, 0.52), (0.43, 0.38), (0.52, 0.335), (0.63, 0.45), (0.63, 0.548), (0.35, 0.677)]],
        'ya': [[(0.758, 0.549), (0.62, 0.54), (0.73, 0.65), (0.45, 0.76), (0.31, 0.54)]],
    },
}

# Letters that share the body of another one (only the dots change).
SAME_BODY = {
    'ta': 'ba', 'tha': 'ba', 'nun': 'ba', 'ya': 'ba',
    'ha': 'jim', 'kha': 'jim', 'shin': 'sin', 'dad': 'sad', 'zaa': 'taa', 'ghayn': 'ayn',
    'qaf': 'fa', 'dhal': 'dal', 'zay': 'ra',
}

NOTES = {
    'initial': {
        'ba': 'De la pointe vers le bas, puis vers la gauche jusqu’à l’attache ; les points ensuite.',
        'jim': 'Le chapeau de gauche à droite, puis la descente vers l’attache à gauche.',
        'sin': 'Les trois dents de droite à gauche (on descend, on remonte), puis l’attache.',
        'sad': 'La boucle dans le sens des aiguilles d’une montre, la petite dent, puis l’attache.',
        'taa': 'La boucle d’abord jusqu’à l’attache, la barre verticale ensuite (de haut en bas).',
        'ayn': 'La tête de droite à gauche, la petite lèvre vers la droite, puis retour vers l’attache.',
        'fa': 'La tête (boucle), puis la descente et l’attache à gauche.',
        'kaf': 'Un seul trait : du haut vers la gauche, puis vers la droite, puis l’attache.',
        'lam': 'De haut en bas jusqu’à l’attache.',
        'mim': 'La tête dans le sens des aiguilles d’une montre, puis l’attache.',
        'haa': 'Modèle le moins sûr : la pointe, la grande boucle de droite, le trait du milieu, la petite boucle de gauche, puis l’attache.',
    },
    'medial': {
        'ba': 'On arrive par la droite, on monte à la dent, on redescend, on repart à gauche.',
        'jim': 'On arrive par la droite, le chapeau jusqu’au bout puis retour, et la descente vers l’attache.',
        'sin': 'On arrive par la droite, les trois dents (monter, descendre), puis l’attache.',
        'sad': 'On arrive par la droite, la boucle (bas, gauche, haut, droite), on repasse sous la boucle, la dent, l’attache.',
        'taa': 'Comme ص pour la boucle, puis la barre verticale de haut en bas.',
        'ayn': 'On arrive par la droite, la tête en montant par la droite et en redescendant par la gauche, puis l’attache.',
        'fa': 'On arrive par la droite, la boucle (bas, gauche, haut, droite), on repasse dessous, puis l’attache.',
        'kaf': 'La base de droite à gauche, puis le trait du haut (vers la gauche puis vers le bas).',
        'lam': 'On arrive par la droite, on monte tout en haut, on redescend, on repart à gauche.',
        'mim': 'On arrive par la droite, la tête (bas, gauche, haut, droite), on repasse dessous, puis l’attache.',
        'haa': 'Modèle le moins sûr : on arrive par la droite, la boucle du haut, puis celle du bas, puis l’attache.',
    },
    'final': {
        'alif': 'On arrive par la droite et on monte (de bas en haut).',
        'ba': 'On arrive par la droite, on monte à la dent, on redescend, puis le bol vers la gauche.',
        'jim': 'On arrive par la droite, le chapeau jusqu’au bout puis retour, puis la grande boucle.',
        'dal': 'On arrive par la droite, on monte, on redescend, puis vers la gauche.',
        'ra': 'On arrive par la droite, on monte à la tête, puis la queue vers le bas à gauche.',
        'sin': 'On arrive par la droite, les dents (monter, descendre), puis le grand bol.',
        'sad': 'On arrive par la droite, la boucle (bas, gauche, haut, droite), on repasse dessous, la dent, puis le bol.',
        'taa': 'Comme ص pour la boucle, puis la barre verticale de haut en bas.',
        'ayn': 'On arrive par la droite, la tête (monter à droite, redescendre à gauche), puis le grand bol.',
        'fa': 'On arrive par la droite, la boucle (bas, gauche, haut, droite), on repasse dessous, puis le corps vers la gauche.',
        'qaf': 'On arrive par la droite, la tête (bas, gauche, haut, droite), puis le bol arrondi.',
        'kaf': 'On arrive par la droite, on monte, on redescend, la base vers la gauche ; le petit signe en dernier (ce n’est pas un point).',
        'lam': 'On arrive par la droite, on monte tout en haut, on redescend, puis le bol.',
        'mim': 'On arrive par la droite, la tête (bas, gauche, haut, droite), on repasse dessous, puis la queue vers le bas.',
        'nun': 'On arrive par la droite, on monte à la pointe, puis le bol.',
        'haa': 'Modèle le moins sûr : on arrive par la droite, on monte, la boucle vers la gauche, retour au trait.',
        'waw': 'On arrive par la droite, la tête (bas, gauche, haut, droite), puis la queue.',
        'ya': 'On arrive par la droite, la petite vague, puis le grand bol ; les points ensuite (droite, gauche).',
    },
}


def letters():
    src = (ROOT / 'src' / 'core' / 'letters.ts').read_text(encoding='utf8')
    rows = re.findall(r"L\('(\w+)', '(.)', '[^']*', '[^']*', '[^']*', (true|false), (\d)", src)
    return [(i, ch, joins == 'true', int(dots)) for i, ch, joins, dots in rows]


def shaped(ch, form):
    return {'initial': ch + ZWJ, 'medial': ZWJ + ch + ZWJ, 'final': ZWJ + ch}[form]


def render(text):
    font = ImageFont.truetype(str(FONT), 800, layout_engine=ImageFont.Layout.RAQM)
    im = Image.new('L', (SIZE, SIZE), 0)
    ImageDraw.Draw(im).text((SIZE / 2, 580), text, font=font, fill=255, anchor='ms', direction='rtl', language='ar')
    return np.array(im) > 128


def skeleton_graph(mask):
    sk = skeletonize(mask)
    g = nx.Graph()
    ys, xs = np.nonzero(sk)
    pix = set(zip(xs.tolist(), ys.tolist()))
    for x, y in pix:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                if (dx or dy) and (x + dx, y + dy) in pix:
                    g.add_edge((x, y), (x + dx, y + dy), weight=(dx * dx + dy * dy) ** 0.5)
    return g


def snap(g, p):
    nodes = np.array(list(g.nodes))
    d = np.hypot(nodes[:, 0] - p[0] * SIZE, nodes[:, 1] - p[1] * SIZE)
    k = int(d.argmin())
    if d[k] > 25:
        raise ValueError(f'waypoint {p} is {d[k]:.0f} px away from the skeleton')
    return tuple(nodes[k].tolist())


def follow(g, waypoints):
    nodes = [snap(g, p) for p in waypoints]
    path = [nodes[0]]
    for a, b in zip(nodes, nodes[1:]):
        path += nx.shortest_path(g, a, b, weight='weight')[1:]
    return path


def simplify(pts, eps):
    """Douglas-Peucker."""
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a
    n = np.hypot(*ab)
    best, idx = -1.0, 0
    for i in range(1, len(pts) - 1):
        p = np.array(pts[i], float)
        d = abs(ab[0] * (a[1] - p[1]) - ab[1] * (a[0] - p[0])) / n if n else np.hypot(*(p - a))
        if d > best:
            best, idx = d, i
    if best <= eps:
        return [pts[0], pts[-1]]
    return simplify(pts[: idx + 1], eps)[:-1] + simplify(pts[idx:], eps)


def to_unit(path):
    pts = simplify([(float(x), float(y)) for x, y in path], 4.0)
    return [[round(x / SIZE, 3), round(y / SIZE, 3)] for x, y in pts]


def build(letter_id, ch, dots, form):
    mask = render(shaped(ch, form))
    lab, n = ndimage.label(mask)
    comps = sorted(range(1, n + 1), key=lambda i: -(lab == i).sum())
    body = skeleton_graph(lab == comps[0])
    spec = W[form].get(letter_id) or W[form][SAME_BODY[letter_id]]
    strokes, others = [], comps[1:]
    for s in spec:
        if s == 'sign':
            sign = max(others, key=lambda i: (lab == i).sum())  # the kaf sign is bigger than a dot
            others = [i for i in others if i != sign]
            g = skeleton_graph(lab == sign)
            ends = sorted((nd for nd in g.nodes if g.degree(nd) == 1), key=lambda nd: nd[1])
            strokes.append(to_unit(nx.shortest_path(g, ends[0], ends[-1], weight='weight')))
        else:
            strokes.append(to_unit(follow(body, s)))
    if len(others) != dots:
        raise ValueError(f'{letter_id} {form}: {len(others)} dots found, {dots} expected')
    centres = []
    for i in others:
        ys, xs = np.nonzero(lab == i)
        centres.append((round(xs.mean() / SIZE, 3), round(ys.mean() / SIZE, 3)))
    if len(centres) == 3:
        top = min(centres, key=lambda c: c[1])
        rest = sorted([c for c in centres if c != top], key=lambda c: -c[0])
        centres = rest + [top]
    else:
        centres.sort(key=lambda c: -c[0])
    strokes += [[list(c)] for c in centres]
    entry = {'strokes': strokes}
    note = NOTES[form].get(letter_id)
    if note:
        entry['note'] = note
    return entry


def dump(data):
    # Same layout as isolated.json: one stroke per line.
    out = ['{']
    out.append(f' "form": {json.dumps(data["form"])},')
    out.append(f' "status": {json.dumps(data["status"], ensure_ascii=False)},')
    out.append(f' "frame": {json.dumps(data["frame"], ensure_ascii=False)},')
    out.append(' "letters": {')
    items = list(data['letters'].items())
    for k, (lid, e) in enumerate(items):
        out.append(f'  "{lid}": {{')
        out.append('   "strokes": [')
        out.append(',\n'.join('    ' + json.dumps(s, separators=(',', ':')) for s in e['strokes']))
        out.append('   ]' + (',' if 'note' in e else ''))
        if 'note' in e:
            out.append(f'   "note": {json.dumps(e["note"], ensure_ascii=False)}')
        out.append('  }' + (',' if k < len(items) - 1 else ''))
    out.append(' }')
    out.append('}')
    return '\n'.join(out) + '\n'


def main():
    if not features.check('raqm'):
        sys.exit('Pillow must be built with libraqm (Arabic shaping).')
    errors = []
    for form in FORMS:
        data = {
            'form': form,
            'status': 'à valider',
            'frame': 'Coordonnées 0..1 (x vers la droite, y vers le bas), alignées sur Noto Naskh Arabic : '
                     'ligne de base y=0,58, 1 em = 0,8. Généré par scripts/make-joined-strokes.py en suivant '
                     'le squelette de la police, vérifié avec scripts/preview-strokes.mjs.',
            'letters': {},
        }
        for lid, ch, joins, dots in letters():
            if form != 'final' and not joins:
                continue  # alif, dal, dhal, ra, zay, waw never join on their left
            try:
                data['letters'][lid] = build(lid, ch, dots, form)
            except ValueError as e:
                errors.append(f'{form} {lid}: {e}')
        (ROOT / 'assets' / 'strokes' / f'{form}.json').write_text(dump(data), encoding='utf8')
        print(form, len(data['letters']), 'letters')
    if errors:
        sys.exit('\n'.join(errors))


if __name__ == '__main__':
    main()
