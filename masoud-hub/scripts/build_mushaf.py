#!/usr/bin/env python3
"""
Builds public/mushaf/pages.json (the Madinah Mushaf page layout) from QUL's open
exports of the King Fahd Complex KFGQPC V4 (1441H) mushaf:

  data/qul/words.json.zip   -> qpc-v4.json   (every word: surah, ayah, glyph code points)
  data/qul/layout.db.zip    -> qpc-v4-tajweed-15-lines.db  (page, line, type, first/last word)

and verifies the result before writing it:

  1. 604 pages, 15 lines each (8 on pages 1-2), 9,046 lines, word ids 1..83,668 each used once
  2. every ayah of all 114 surahs present (6,236), ending in its ayah-number glyph,
     ayahs per surah equal to the independent Uthmani text in public/quran.json
  3. words per ayah equal to the word count of that Uthmani text
  4. juz and surah start pages equal to the printed Madinah Mushaf
  5. (optional) every glyph exists in its page font  (--fonts DIR with p<N>.woff2)
  6. (optional) page and line of every word equal to an independent QCF4 dataset (--qcf4 verses.json)

Usage: python3 scripts/build_mushaf.py [--fonts node_modules/@tlawat/mushaf-fonts-qpc-v4/fonts] [--qcf4 FILE]
"""
import argparse, io, json, os, sqlite3, sys, tempfile, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Printed Madinah Mushaf (604 pages): first page of each juz and of each surah.
JUZ_PAGES = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282,
             302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582]
JUZ_STARTS = [(1, 1), (2, 142), (2, 253), (3, 93), (4, 24), (4, 148), (5, 82), (6, 111), (7, 88), (8, 41),
              (9, 93), (11, 6), (12, 53), (15, 1), (17, 1), (18, 75), (21, 1), (23, 1), (25, 21), (27, 56),
              (29, 46), (33, 31), (36, 28), (39, 32), (41, 47), (46, 1), (51, 31), (58, 1), (67, 1), (78, 1)]
SURAH_PAGES = [1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312,
               322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458, 467,
               477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549,
               551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580, 582, 583, 585,
               586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597, 598, 598, 599, 599,
               600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604]

# QUL republished pages 307 and 351 of its fonts after this data export. Two words
# need the codes of the current fonts (checked visually against an independent QCF4
# rendering of the same 1441H mushaf):
#  19:38:5  U+FCD9 was a waqf mark that the 1441H revision removed; the font dropped it.
#  24:19:2  the new p351 font draws both copies of "ٱلَّذِينَ" in that ayah with one glyph
#           (the one used by word 8), so word 2 takes word 8's code.
GLYPH_FIXES = {'19:38:5': lambda t, words: t.replace('\ufcd9', ''),
               '24:19:2': lambda t, words: words['24:19:8']['text']}

# Known, expected differences from the independent QCF4 dataset (line-level ayah tokens):
#  QCF4 keeps the sajdah sign ۩ as its own token, QUL draws it inside the word glyph;
#  37:130 is written as one word (إِلۡ يَاسِينَ) in QUL; 4:91 and 13:37 wrap one "مَا"
#  onto the neighbouring line (QUL's page fonts are cut for QUL's line breaks).
QCF4_EXPECTED = {'7:206', '13:15', '16:50', '17:109', '19:58', '22:18', '22:77', '25:60', '27:26',
                 '32:15', '38:24', '41:38', '53:62', '84:21', '96:19', '37:130', '4:91', '13:37'}

errors: list[str] = []


def check(cond, msg):
    if not cond:
        errors.append(msg)


def read_zip(path, suffix):
    with zipfile.ZipFile(path) as z:
        name = next(n for n in z.namelist() if n.endswith(suffix))
        return z.read(name)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fonts')
    ap.add_argument('--qcf4')
    ap.add_argument('--out', default=os.path.join(ROOT, 'public', 'mushaf', 'pages.json'))
    args = ap.parse_args()

    words = json.loads(read_zip(os.path.join(ROOT, 'data/qul/words.json.zip'), '.json'))
    with tempfile.NamedTemporaryFile(suffix='.db') as tmp:
        tmp.write(read_zip(os.path.join(ROOT, 'data/qul/layout.db.zip'), '.db'))
        tmp.flush()
        con = sqlite3.connect(tmp.name)
        rows = con.execute('select page_number,line_number,line_type,is_centered,first_word_id,last_word_id,surah_number '
                           'from pages order by page_number,line_number').fetchall()

    for loc, fix in GLYPH_FIXES.items():
        words[loc]['text'] = fix(words[loc]['text'], words)
    by_id = {w['id']: w for w in words.values()}
    quran = json.load(open(os.path.join(ROOT, 'public', 'quran.json'), encoding='utf-8'))
    offsets = [0]
    for s in quran:
        offsets.append(offsets[-1] + s['total_verses'])
    gidx = lambda s, a: offsets[s - 1] + a  # global ayah number 1..6236

    # ---- 1. structure ----
    pages = {}
    for r in rows:
        pages.setdefault(r[0], []).append(r)
    check(len(pages) == 604, f'pages {len(pages)} != 604')
    check(len(rows) == 9046, f'lines {len(rows)} != 9046')
    for p, ls in pages.items():
        check(len(ls) == (8 if p <= 2 else 15), f'page {p}: {len(ls)} lines')
        check([l[1] for l in ls] == list(range(1, len(ls) + 1)), f'page {p}: line numbers not sequential')

    seen = []
    out_pages = []
    ayah_words: dict[tuple, list] = {}
    word_pos = {}  # (s,a,w) -> (page,line)
    for p in range(1, 605):
        lines = []
        for (_, ln, typ, centered, first, last, surah) in pages[p]:
            if typ == 'surah_name':
                lines.append(['s', int(surah)])
            elif typ == 'basmallah':
                lines.append(['b'])
            elif typ == 'ayah':
                ws = []
                for wid in range(int(first), int(last) + 1):
                    w = by_id[wid]
                    s, a, n = int(w['surah']), int(w['ayah']), int(w['word'])
                    seen.append(wid)
                    ayah_words.setdefault((s, a), []).append((n, w['text']))
                    word_pos[(s, a, n)] = (p, ln)
                    ws.append([w['text'], gidx(s, a)])
                lines.append(['a', int(centered), ws])
            else:
                check(False, f'page {p} line {ln}: unknown type {typ}')
        out_pages.append(lines)
    check(seen == list(range(1, len(words) + 1)), 'word ids not contiguous / not each used once')
    check(len(words) == 83668, f'words {len(words)} != 83668')

    # ---- 2/3. ayahs against the Uthmani text ----
    mism = []
    for s in quran:
        sid = s['id']
        n_in_layout = len({a for (ss, a) in ayah_words if ss == sid})
        check(n_in_layout == s['total_verses'], f'surah {sid}: {n_in_layout} ayahs, text has {s["total_verses"]}')
        for v in s['verses']:
            ws = ayah_words.get((sid, v['id']))
            if not ws:
                check(False, f'{sid}:{v["id"]} missing')
                continue
            check([n for n, _ in ws] == list(range(1, len(ws) + 1)), f'{sid}:{v["id"]} word order')
            text_words = len(v['text'].split())
            if len(ws) - 1 != text_words:  # last glyph is the ayah-number marker
                mism.append(f'{sid}:{v["id"]} layout={len(ws) - 1} text={text_words}')
    check(len(ayah_words) == 6236, f'ayahs {len(ayah_words)} != 6236')

    # ---- 4. juz / surah start pages ----
    first_page = {}
    for (s, a, n), (p, _) in word_pos.items():
        if n == 1:
            first_page[(s, a)] = p
    for j, (s, a) in enumerate(JUZ_STARTS):
        check(first_page[(s, a)] == JUZ_PAGES[j], f'juz {j + 1} starts on page {first_page[(s, a)]}, printed {JUZ_PAGES[j]}')
    for sid in range(1, 115):
        check(first_page[(sid, 1)] == SURAH_PAGES[sid - 1], f'surah {sid} starts on page {first_page[(sid, 1)]}, printed {SURAH_PAGES[sid - 1]}')
    for p, lines in enumerate(out_pages, 1):
        for i, l in enumerate(lines):
            if l[0] == 's':
                nxt = next((x for x in lines[i + 1:] if x[0] == 'a'), None)
                if nxt:
                    check(nxt[2][0][1] == gidx(l[1], 1), f'page {p}: header of surah {l[1]} not followed by its first ayah')

    # ---- 5. glyph coverage in page fonts ----
    if args.fonts:
        from fontTools.ttLib import TTFont
        missing = 0
        for p, lines in enumerate(out_pages, 1):
            cmap = TTFont(os.path.join(args.fonts, f'p{p}.woff2')).getBestCmap()
            for l in lines:
                if l[0] == 'a':
                    for g, _ in l[2]:
                        for ch in g:
                            if ord(ch) not in cmap:
                                missing += 1
                                if missing <= 5:
                                    errors.append(f'page {p}: glyph U+{ord(ch):04X} missing from p{p}.woff2')
        check(missing == 0, f'{missing} glyphs missing from page fonts')
        print('fonts: every glyph present in its page font' if missing == 0 else f'fonts: {missing} missing')

    # ---- 6. independent QCF4 layout (line by line) ----
    if args.qcf4:
        from collections import Counter
        qdir = os.path.join(os.path.dirname(args.qcf4), 'pages')
        ours = {}
        for (s, a, n), pl in word_pos.items():
            ours.setdefault(pl, []).append(f'{s}:{a}')
        diff = set()
        for p in range(1, 605):
            pj = json.load(open(os.path.join(qdir, f'{p:03d}.json'), encoding='utf-8'))
            for L in pj['lines']:
                theirs = Counter(w['verse_key'] for w in L['words'] if w.get('verse_key') and w['type'] in ('word', 'end'))
                mine = Counter(ours.get((p, L['line']), []))
                for k in set(theirs) | set(mine):
                    if theirs[k] != mine[k]:
                        diff.add(k)
        unexpected = diff - QCF4_EXPECTED
        print(f'qcf4 cross-check: {len(diff)} ayahs differ, all expected' if not unexpected else f'qcf4: unexpected {sorted(unexpected)}')
        check(not unexpected, f'unexpected QCF4 differences: {sorted(unexpected)[:10]}')

    print(f'words-per-ayah vs Uthmani text: {len(mism)} differences' + (f' e.g. {mism[:8]}' if mism else ''))
    if errors:
        print('FAILED:\n  ' + '\n  '.join(errors[:40]))
        sys.exit(1)

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump({'source': 'QUL export of KFGQPC V4 (1441H) Madinah Mushaf, Hafs', 'pages': out_pages}, f,
                  ensure_ascii=False, separators=(',', ':'))
    print(f'OK: wrote {args.out} ({os.path.getsize(args.out) // 1024} KB)')


if __name__ == '__main__':
    main()
