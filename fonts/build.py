# Ikonu fonts Windows datoriem (un vecākiem Android): Noto Color Emoji (SIL OFL), tikai spēlēs lietotās zīmes.
# Palaist no repo saknes, kad spēlēm pieliktas jaunas emocijzīmes:
#   python3 fonts/build.py Noto-COLRv1.ttf emoji-test.txt     (vajag: pip install fonttools brotli)
# Avoti: github.com/googlefonts/noto-emoji 2D/fonts/Noto-COLRv1.ttf · unicode.org/Public/emoji/latest/emoji-test.txt
# Pēc tam tw-common.js nomainīt unicode-range (skripts to izdrukā un ieraksta pats).
import re, subprocess, sys
from fontTools import subset
src, tst = sys.argv[1], sys.argv[2]
seqs = set()
for l in open(tst):
    m = re.match(r'([0-9A-F ]+?)\s*;', l)
    if m: seqs.add(''.join(chr(int(x, 16)) for x in m[1].split()))
rx = re.compile('|'.join(map(re.escape, sorted(seqs, key=len, reverse=True))))
# šīs spēlēs ir baltas pogu zīmes, nevis krāsainas ikonas – paliek parastajā fontā
TXT = set('⚙✔↔⏱✖❄⏸▶◀⏮⏭☀⏯©®™⤴➡⬅⬆⬇✈‼⁉ℹ↩↪⤵✏✂☑')
used = set()
for f in subprocess.check_output(['git', 'ls-files'], text=True).split('\n'):
    if re.search(r'\.(js|html|css|json)$', f):
        for m in rx.findall(open(f, encoding='utf8').read()): used.add(m)
cps = {ord(c) for s in used for c in s if c not in TXT and ord(c) > 0xFF} | {0x200D, 0xFE0F}
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.notdef_outline = False; o.name_IDs = ['*']
f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(unicodes=cps); s.subset(f); subset.save_font(f, 'fonts/ikonas.woff2', o)
r, L = [], sorted(cps); a = b = L[0]
for c in L[1:] + [None]:
    if c is not None and c == b + 1: b = c; continue
    r.append(f'U+{a:X}' + (f'-{b:X}' if b > a else '')); a = b = c
rng = ','.join(r); t = open('tw-common.js', encoding='utf8').read()
t2 = re.sub(r"(unicodeRange: ')[^']*'", lambda m: m[1] + rng + "'", t); open('tw-common.js', 'w', encoding='utf8').write(t2)
print(len(used), 'zīmes,', len(cps), 'kodi, unicode-range', len(rng), 'ierakstīts' if t2 != t else 'NAV mainīts')
