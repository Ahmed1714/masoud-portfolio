import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { basmalahGlyphs, loadPageFont, type Mushaf } from '../lib/mushaf';
import { toArabicDigits } from '../lib/quran';

export interface PageColors {
  bg: string;
  fg: string;
  hl: string;
}

interface Props {
  m: Mushaf;
  page: number;
  width: number;
  colors: PageColors;
  active?: number | null; // ayah being recited / selected
  hidden?: Set<number>; // ayahs hidden for memorization tests
  onAyah?: (g: number) => void;
}

const LINE_H = 0.104; // line height as a fraction of page width (15 lines ≈ printed proportions)

/**
 * One page of the Madinah Mushaf, drawn line by line exactly as printed:
 * same 15 lines, same words on each line, glyphs from the KFGQPC page font.
 * Lines are justified edge to edge like the printed page; short lines stay centred.
 */
export const MushafPage = memo(function MushafPage({ m, page, width, colors, active, hidden, onAyah }: Props) {
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState(width / 17);
  const lines = m.pages[page - 1];
  const pad = Math.round(width * 0.045);
  const inner = width - pad * 2;
  const measureRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let alive = true;
    setReady(false);
    Promise.all([loadPageFont(page), loadPageFont(1)]).then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [page]);

  // Fit the widest line of this page to the page width.
  useLayoutEffect(() => {
    if (!ready) return;
    const c = (measureRef.current ??= document.createElement('canvas'));
    const ctx = c.getContext('2d')!;
    ctx.font = `100px qpc${page}`;
    let widest = 0;
    for (const l of lines)
      if (l[0] === 'a' && !l[1]) {
        const w = l[2].reduce((a, [t]) => a + ctx.measureText(t).width, 0);
        widest = Math.max(widest, w);
      }
    if (widest) setSize(Math.min((inner / widest) * 100 * 0.93, width / 13));
  }, [ready, page, lines, inner, width]);

  const lineH = width * LINE_H;
  const basmalah = basmalahGlyphs(m);

  return (
    <div
      className="mushaf-page"
      style={{ width, height: lineH * 15 + pad * 2.2, padding: `${pad}px ${pad}px`, background: colors.bg, color: colors.fg, opacity: ready ? 1 : 0.0001 }}
      data-page={page}
    >
      {lines.map((l, i) => {
        if (l[0] === 's') {
          return (
            <div key={i} className="m-line" style={{ height: lineH }}>
              <div className="surah-frame" style={{ borderColor: colors.fg, color: colors.fg, height: lineH * 0.82, fontSize: lineH * 0.42 }}>
                <span className="orn" style={{ background: colors.fg }} />
                سُورَةُ {m.quran[l[1] - 1].name}
                <span className="orn" style={{ background: colors.fg }} />
              </div>
            </div>
          );
        }
        if (l[0] === 'b') {
          return (
            <div key={i} className="m-line centered" style={{ height: lineH, fontFamily: 'qpc1', fontSize: size * 0.95 }}>
              {basmalah.map((t, j) => (
                <span key={j} className="w">
                  {t}
                </span>
              ))}
            </div>
          );
        }
        const [, centered, words] = l;
        return (
          <div key={i} className={`m-line ${centered ? 'centered' : ''}`} style={{ height: lineH, fontFamily: `qpc${page}`, fontSize: size }}>
            {words.map(([t, g], j) => {
              const isHidden = hidden?.has(g);
              return (
                <span
                  key={j}
                  className={`w ${active === g ? 'on' : ''} ${isHidden ? 'veil' : ''}`}
                  style={active === g ? { background: colors.hl } : undefined}
                  onClick={onAyah ? () => onAyah(g) : undefined}
                >
                  {t}
                </span>
              );
            })}
          </div>
        );
      })}
      <div className="page-foot" style={{ color: colors.fg }}>
        {toArabicDigits(page)}
      </div>
    </div>
  );
});
