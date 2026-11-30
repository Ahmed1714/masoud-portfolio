/**
 * Madinah Mushaf (KFGQPC V4, 1441H, Hafs) page layout.
 * Data: public/mushaf/pages.json built and verified by scripts/build_mushaf.py from QUL's exports.
 * Fonts: one KFGQPC page font per page (public/mushaf/fonts/p<N>.woff2), bundled for offline use.
 */
import { JUZ_STARTS, loadQuran, type Surah } from './quran';

/** A word: [glyph text in the page font, global ayah number 1..6236] */
export type MWord = [string, number];
export type MLine = ['s', number] | ['b'] | ['a', 0 | 1, MWord[]];
export type MPage = MLine[];

export const PAGES = 604;

export interface Mushaf {
  pages: MPage[];
  quran: Surah[];
  /** global ayah -> page */
  pageOfAyah: Int16Array;
  /** page -> [firstAyah, lastAyah] (global) */
  ayahRange: [number, number][];
  /** global ayah -> [surah, ayah] */
  keyOf: (g: number) => [number, number];
  globalOf: (s: number, a: number) => number;
  juzOfPage: (p: number) => number;
  surahsOnPage: (p: number) => number[];
}

let cache: Promise<Mushaf> | null = null;

export function loadMushaf(): Promise<Mushaf> {
  cache ??= Promise.all([fetch('./mushaf/pages.json').then((r) => r.json()), loadQuran()]).then(([data, quran]) => {
    const pages = data.pages as MPage[];
    const offsets = [0];
    for (const s of quran) offsets.push(offsets[offsets.length - 1] + s.total_verses);
    const globalOf = (s: number, a: number) => offsets[s - 1] + a;
    const keyOf = (g: number): [number, number] => {
      let s = 1;
      while (s < 114 && offsets[s] < g) s++;
      return [s, g - offsets[s - 1]];
    };
    const pageOfAyah = new Int16Array(6237);
    const ayahRange: [number, number][] = [];
    pages.forEach((page, i) => {
      let lo = 99999,
        hi = 0;
      for (const l of page)
        if (l[0] === 'a')
          for (const [, g] of l[2]) {
            if (!pageOfAyah[g]) pageOfAyah[g] = i + 1;
            lo = Math.min(lo, g);
            hi = Math.max(hi, g);
          }
      ayahRange.push([lo, hi]);
    });
    const juzPages = JUZ_STARTS.map(([s, a]) => pageOfAyah[globalOf(s, a)]);
    const juzOfPage = (p: number) => {
      let j = 1;
      juzPages.forEach((jp, i) => p >= jp && (j = i + 1));
      return j;
    };
    const surahsOnPage = (p: number) => {
      const [lo, hi] = ayahRange[p - 1];
      const out: number[] = [];
      for (let g = lo; g <= hi; g++) {
        const s = keyOf(g)[0];
        if (!out.includes(s)) out.push(s);
      }
      return out;
    };
    return { pages, quran, pageOfAyah, ayahRange, keyOf, globalOf, juzOfPage, surahsOnPage };
  });
  return cache;
}

const loaded = new Map<number, Promise<void>>();

/** Loads (once) the KFGQPC font of a page. Page 1's font also draws the basmalah lines. */
export function loadPageFont(p: number): Promise<void> {
  if (p < 1 || p > PAGES) return Promise.resolve();
  let pr = loaded.get(p);
  if (!pr) {
    const face = new FontFace(`qpc${p}`, `url(./mushaf/fonts/p${p}.woff2)`, { display: 'block' });
    pr = face.load().then((f) => {
      document.fonts.add(f);
    });
    loaded.set(p, pr);
  }
  return pr;
}

/** Glyphs of "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ" from page 1 (Al-Fatihah 1:1 without its ayah marker). */
export function basmalahGlyphs(m: Mushaf): string[] {
  const l = m.pages[0].find((x) => x[0] === 'a') as ['a', 0 | 1, MWord[]];
  return l[2].filter(([, g]) => g === 1).slice(0, -1).map(([t]) => t);
}

export const SURAH_NAMES_AR = (q: Surah[], s: number) => q[s - 1].name;
