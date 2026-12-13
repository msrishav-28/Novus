#!/usr/bin/env python3
"""
Build the two Thai webfonts the Thai pages use (src/styles/scripts.css), from the Fontsource packages in
devDependencies, into src/assets/fonts/.

Why generated, not imported: Fontsource's Thai file of Noto Sans Thai carries every weight 100-900 and every width
62.5-100 (46 kB). The design uses weights 400-700 and widths 75 (the condensed display, beside Instrument Sans at 75%)
to 100 (running text, labels), so we keep exactly that. Both axes stay: a single width would set the hero's Thai wide
beside the condensed Latin (or running text condensed), and the two widths as separate files cost more than one file
with the axis. The serif accent is one instance of Noto Serif Thai (the colour and measure of Instrument Serif's italic
beside it). unicode-range keeps both off every page that shows no Thai, and the stacks that name them exist only on
Thai pages, so nobody else downloads them.

The whole Thai block, not the letters the copy uses today: place names are unbounded and the copy changes. Every
layout feature is kept: where a tone mark sits over an upper vowel (ที่ ปี้), how marks move left on the tall consonants
(ป ฝ ฟ), sara am's split (น้ำ) and the descender-less ญ ฐ over a lower vowel (ญู ฐู) all live in GSUB and GPOS, with
the alternate glyphs they pick. The dotted circle (U+25CC) is kept, which a shaper draws under a mark that has no
letter; so are ZWSP (Thai's invisible word break, which copy may carry), ZWNJ and ZWJ, so none of them is ever asked
of a system face. Subsetting runs before instancing, without lazy loading, or fontTools' instancer trips on gvar.

The space and no-break space are kept in the sans: mono labels take them from it ('Watched Thai Space', scripts.css),
or the space between two Thai phrases in a mono slot is Martian Mono's full cell.

Usage: python3 scripts/build-thai-fonts.py   (needs: pip install fonttools brotli; npm ci for the sources)
"""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'assets' / 'fonts'
SRC = ROOT / 'node_modules' / '@fontsource-variable'
# The Thai block, ZWSP / ZWNJ / ZWJ, the dotted circle, and the two spaces.
UNICODES = [0x0020, 0x00A0] + list(range(0x0E00, 0x0E80)) + [0x200B, 0x200C, 0x200D, 0x25CC]
SERIF_WGHT = 380
SERIF_WDTH = 75


def subset_font(src: Path) -> TTFont:
    font = TTFont(src, lazy=False)
    opts = subset.Options()
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.name_languages = ['*']
    opts.notdef_outline = True
    opts.glyph_names = False
    opts.hinting = False
    sub = subset.Subsetter(options=opts)
    sub.populate(unicodes=UNICODES)
    sub.subset(font)
    return font


def save(font: TTFont, name: str) -> None:
    font.flavor = 'woff2'
    path = OUT / name
    font.save(path)
    print(f'{path.relative_to(ROOT)}: {path.stat().st_size:,} bytes')


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    sans = subset_font(SRC / 'noto-sans-thai/files/noto-sans-thai-thai-standard-normal.woff2')
    sans = instancer.instantiateVariableFont(sans, {'wght': (400, 700), 'wdth': (75, 100)})
    save(sans, 'noto-sans-thai-wght400-700-wdth75-100.woff2')
    serif = subset_font(SRC / 'noto-serif-thai/files/noto-serif-thai-thai-standard-normal.woff2')
    serif = instancer.instantiateVariableFont(serif, {'wght': SERIF_WGHT, 'wdth': SERIF_WDTH})
    save(serif, f"noto-serif-thai-{SERIF_WGHT}-{int(SERIF_WDTH)}.woff2")


if __name__ == '__main__':
    main()
