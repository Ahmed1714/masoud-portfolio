import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MushafPage } from '../../components/MushafPage';
import { Chips, Sheet, toast } from '../../components/ui';
import { Icon } from '../../components/brand';
import { loadPageFont, PAGES, type Mushaf } from '../../lib/mushaf';
import { toArabicDigits } from '../../lib/quran';
import { RECITERS } from '../../lib/reciters';
import { ARABIC_FONTS, fontCss, getSettingsSync, READING_THEMES, saveSettings, themeColors, type Settings } from '../../lib/settings';
import { getPlayer, playPlan, subscribePlayer, type PlayerState } from '../../lib/player';
import { markPageRead, reviewed, setBookmark, setHifz, useHifz } from '../../lib/wird';

type Q = Settings['quran'];

function useQuranPrefs(): [Q, (p: Partial<Q>) => void] {
  const [q, setQ] = useState(getSettingsSync().quran);
  const update = (p: Partial<Q>) => {
    const s = getSettingsSync();
    const next = { ...s.quran, ...p };
    setQ(next);
    saveSettings({ ...s, quran: next });
  };
  return [q, update];
}

function usePlayer() {
  const [p, setP] = useState<PlayerState>(getPlayer());
  useEffect(() => subscribePlayer(setP), []);
  return p;
}

// ---------------- settings sheet ----------------

function ReadingSettings({ q, set, onClose }: { q: Q; set: (p: Partial<Q>) => void; onClose: () => void }) {
  return (
    <Sheet title="إعدادات القراءة" onClose={onClose}>
      <label>طريقة العرض</label>
      <Chips
        options={[
          { id: 'flip', label: 'صفحات بالتقليب' },
          { id: 'scroll', label: 'صفحات بالطول' },
          { id: 'text', label: 'نص بخط تختاره' },
        ]}
        value={q.view}
        onChange={(view) => set({ view })}
      />
      {q.view === 'flip' && (
        <>
          <label>حركة تقليب الصفحة</label>
          <Chips
            options={[
              { id: 'curl', label: 'تقليب ورقة' },
              { id: 'slide', label: 'انزلاق' },
              { id: 'none', label: 'بدون' },
            ]}
            value={q.transition}
            onChange={(transition) => set({ transition })}
          />
        </>
      )}
      <label>الألوان</label>
      <div className="swatches">
        {READING_THEMES.map((t) => (
          <button key={t.id} className={`swatch ${q.theme === t.id ? 'on' : ''}`} style={{ background: t.bg, color: t.fg }} onClick={() => set({ theme: t.id })}>
            <span style={{ fontFamily: "'Amiri Quran', serif" }}>بِسۡمِ</span>
            <small>{t.label}</small>
          </button>
        ))}
        <button className={`swatch ${q.theme === 'custom' ? 'on' : ''}`} style={{ background: q.custom.bg, color: q.custom.fg }} onClick={() => set({ theme: 'custom' })}>
          <span>🎨</span>
          <small>ألوانك</small>
        </button>
      </div>
      {q.theme === 'custom' && (
        <div className="grid3" style={{ marginTop: 10 }}>
          {(
            [
              ['bg', 'الخلفية'],
              ['fg', 'الخط'],
              ['hl', 'التظليل'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="color-pick">
              <input type="color" value={q.custom[k].startsWith('#') ? q.custom[k] : '#fccc00'} onChange={(e) => set({ custom: { ...q.custom, [k]: k === 'hl' ? e.target.value + '59' : e.target.value } })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      )}
      {q.view === 'text' ? (
        <>
          <label>الخط</label>
          <Chips options={ARABIC_FONTS.map((f) => ({ id: f.id, label: f.label }))} value={q.textFont} onChange={(textFont) => set({ textFont })} />
          <label>حجم الخط: {q.fontSize}</label>
          <input type="range" min={18} max={48} value={q.fontSize} onChange={(e) => set({ fontSize: Number(e.target.value) })} />
        </>
      ) : (
        <>
          <label>الحجم: {Math.round(q.zoom * 100)}%</label>
          <input type="range" min={100} max={180} step={5} value={q.zoom * 100} onChange={(e) => set({ zoom: Number(e.target.value) / 100 })} />
          <div className="muted">الصفحة بتفضل زي المصحف بالظبط — لو كبّرت اسحب يمين وشمال.</div>
        </>
      )}
      <label>القارئ</label>
      <select value={q.reciterId} onChange={(e) => set({ reciterId: e.target.value })}>
        {RECITERS.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
    </Sheet>
  );
}

// ---------------- ayah actions ----------------

function AyahSheet({ m, g, q, onClose, onHifz }: { m: Mushaf; g: number; q: Q; onClose: () => void; onHifz: () => void }) {
  const [s, a] = m.keyOf(g);
  const sura = m.quran[s - 1];
  const page = m.pageOfAyah[g];
  const [rep, setRep] = useState(3);
  const [range, setRange] = useState(2);
  const base = { kind: 'ayahs' as const, reciterId: q.reciterId, gapSec: 0, rate: 1 };
  return (
    <Sheet title={`${sura.name} · آية ${toArabicDigits(a)}`} onClose={onClose}>
      <div className="ayah-preview" style={{ fontFamily: fontCss('amiri-quran') }}>
        {sura.verses[a - 1].text}
      </div>
      <div className="grid2" style={{ marginTop: 12 }}>
        <button
          className="btn primary"
          onClick={() => {
            playPlan({ ...base, from: g, to: m.globalOf(s, sura.total_verses), ayahRepeat: 1, rangeRepeat: 1, title: `سورة ${sura.name}` });
            onClose();
          }}
        >
          <Icon name="play" size={16} /> استمع من هنا
        </button>
        <button
          className="btn"
          onClick={async () => {
            await setBookmark(page);
            toast('📍 اتحفظ مكانك');
            onClose();
          }}
        >
          📍 علامة هنا
        </button>
      </div>

      <label>كرّر الآية</label>
      <div className="row">
        <Chips options={[1, 3, 5, 7, 10, 0].map((n) => ({ id: String(n), label: n ? `${toArabicDigits(n)} مرات` : '∞ بلا توقف' }))} value={String(rep)} onChange={(v) => setRep(Number(v))} />
      </div>
      <button
        className="btn teal block"
        style={{ marginTop: 8 }}
        onClick={() => {
          playPlan({ ...base, from: g, to: g, ayahRepeat: rep, rangeRepeat: 1, gapSec: 1, title: `تكرار ${sura.name} ${a}` });
          onClose();
        }}
      >
        🔁 كرّر الآية دي
      </button>

      <label>كرّر الصفحة كلها ({toArabicDigits(page)})</label>
      <Chips options={[1, 2, 3, 5, 10, 0].map((n) => ({ id: String(n), label: n ? `${toArabicDigits(n)} مرات` : '∞' }))} value={String(range)} onChange={(v) => setRange(Number(v))} />
      <button
        className="btn teal block"
        style={{ marginTop: 8 }}
        onClick={() => {
          const [lo, hi] = m.ayahRange[page - 1];
          playPlan({ ...base, from: lo, to: hi, ayahRepeat: rep > 1 ? rep : 1, rangeRepeat: range, gapSec: 1, title: `تكرار صفحة ${page}` });
          onClose();
        }}
      >
        📄 كرّر الصفحة
      </button>

      <div className="row wrap" style={{ marginTop: 12 }}>
        <button
          className="btn sm"
          onClick={() => {
            navigator.clipboard.writeText(`${sura.verses[a - 1].text} ﴿${a}﴾ [${sura.name}]`).then(() => toast('اتنسخت'));
          }}
        >
          <Icon name="copy" size={14} /> نسخ الآية
        </button>
        <button
          className="btn sm"
          onClick={() => {
            onHifz();
            onClose();
          }}
        >
          🧠 احفظ الصفحة دي
        </button>
      </div>
    </Sheet>
  );
}

// ---------------- page views ----------------

/** Inner size (without padding) of the reading area, so a whole page can be fitted between the bars. */
function useBox(ref: React.RefObject<HTMLElement | null>) {
  const [box, setBox] = useState({ w: 360, h: 640 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cs = getComputedStyle(el);
      const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      setBox({ w: el.clientWidth, h });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

/** height / width of a mushaf page as drawn by MushafPage (15 lines + margins) */
const PAGE_RATIO = 0.104 * 15 + 0.045 * 2.2;

function FlipView(props: {
  m: Mushaf;
  page: number;
  go: (p: number) => void;
  width: number;
  q: Q;
  colors: { bg: string; fg: string; hl: string };
  active: number | null;
  hidden?: Set<number>;
  onAyah: (g: number) => void;
  onTapCenter: () => void;
}) {
  const { m, page, go, width, q, colors, active, hidden, onAyah, onTapCenter } = props;
  const [anim, setAnim] = useState<{ from: number; to: number; dir: 1 | -1 } | null>(null);
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    // preload neighbours
    loadPageFont(page + 1);
    loadPageFont(page - 1);
  }, [page]);

  const turn = useCallback(
    (dir: 1 | -1) => {
      const to = page + dir;
      if (to < 1 || to > PAGES || anim) return;
      if (q.transition === 'none') return go(to);
      setAnim({ from: page, to, dir });
      setTimeout(() => {
        go(to);
        setAnim(null);
      }, q.transition === 'curl' ? 620 : 380);
    },
    [page, anim, go, q.transition],
  );

  const pageEl = (p: number, extra?: string, style?: React.CSSProperties) => (
    <div className={`flip-sheet ${extra ?? ''}`} style={style} key={p + (extra ?? '')}>
      <MushafPage m={m} page={p} width={width} colors={colors} active={active} hidden={hidden} onAyah={(g) => !moved.current && onAyah(g)} />
      {extra?.includes('turning') && <div className="flip-shade" />}
    </div>
  );

  let content;
  if (!anim) content = pageEl(page);
  else if (q.transition === 'slide')
    content = (
      <>
        {pageEl(anim.from, `slide-out ${anim.dir > 0 ? 'to-left' : 'to-right'}`)}
        {pageEl(anim.to, `slide-in ${anim.dir > 0 ? 'from-right' : 'from-left'}`)}
      </>
    );
  // Arabic book: the next page lies under the current one; the current page lifts from its left edge and turns over to the right.
  else if (anim.dir > 0)
    content = (
      <>
        {pageEl(anim.to, 'under')}
        {pageEl(anim.from, 'turning turn-next')}
      </>
    );
  else
    content = (
      <>
        {pageEl(anim.from, 'under')}
        {pageEl(anim.to, 'turning turn-prev')}
      </>
    );

  return (
    <div
      className="flip-stage"
      style={{ width, height: 'auto' }}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY, t: Date.now() };
        moved.current = false;
      }}
      onPointerMove={(e) => {
        if (start.current && Math.abs(e.clientX - start.current.x) > 12) moved.current = true;
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1);
        else if (!moved.current && Math.abs(dy) < 10) {
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const rel = (e.clientX - r.left) / r.width;
          if ((e.target as HTMLElement).classList.contains('w')) return; // tapped a word
          if (rel < 0.18) turn(1);
          else if (rel > 0.82) turn(-1);
          else onTapCenter();
        }
        setTimeout(() => (moved.current = false), 0);
      }}
    >
      {content}
    </div>
  );
}

function ScrollView(props: {
  m: Mushaf;
  page: number;
  onVisible: (p: number) => void;
  width: number;
  colors: { bg: string; fg: string; hl: string };
  active: number | null;
  hidden?: Set<number>;
  onAyah: (g: number) => void;
}) {
  const { m, page, onVisible, width, colors, active, hidden, onAyah } = props;
  const [near, setNear] = useState(page);
  const height = width * 0.104 * 15 + width * 0.045 * 2.2;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // jump to the starting page once
    const el = box.current?.querySelector(`[data-slot="${page}"]`);
    el?.scrollIntoView({ block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries)
          if (en.isIntersecting) {
            const p = Number((en.target as HTMLElement).dataset.slot);
            setNear(p);
            onVisible(p);
          }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    box.current?.querySelectorAll('[data-slot]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [onVisible]);
  return (
    <div ref={box} className="scroll-pages">
      {Array.from({ length: PAGES }, (_, i) => i + 1).map((p) => (
        <div key={p} data-slot={p} style={{ height, width, marginBottom: 10 }}>
          {Math.abs(p - near) <= 2 && <MushafPage m={m} page={p} width={width} colors={colors} active={active} hidden={hidden} onAyah={onAyah} />}
        </div>
      ))}
    </div>
  );
}

function TextView({ m, page, q, colors, active, onAyah, go }: { m: Mushaf; page: number; q: Q; colors: { bg: string; fg: string; hl: string }; active: number | null; onAyah: (g: number) => void; go: (p: number) => void }) {
  const surah = m.surahsOnPage(page)[0];
  const sura = m.quran[surah - 1];
  return (
    <div className="text-view" style={{ background: colors.bg, color: colors.fg, fontFamily: fontCss(q.textFont), fontSize: q.fontSize }}>
      <div className="surah-frame" style={{ borderColor: colors.fg, color: colors.fg, fontSize: q.fontSize * 0.8, height: q.fontSize * 1.9, margin: '0 auto 14px' }}>
        <span className="orn" style={{ background: colors.fg }} />
        سُورَةُ {sura.name}
        <span className="orn" style={{ background: colors.fg }} />
      </div>
      {surah !== 1 && surah !== 9 && <div style={{ textAlign: 'center', marginBottom: 8 }}>{m.quran[0].verses[0].text}</div>}
      <div style={{ textAlign: 'justify', lineHeight: 2.2 }}>
        {sura.verses.map((v) => {
          const g = m.globalOf(surah, v.id);
          return (
            <span key={v.id} className="t-ayah" style={active === g ? { background: colors.hl } : undefined} onClick={() => onAyah(g)}>
              {v.text} <span className="t-num">﴿{toArabicDigits(v.id)}﴾</span>{' '}
            </span>
          );
        })}
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 18, fontFamily: 'var(--font-ui)', fontSize: 14 }}>
        {surah < 114 ? (
          <button className="btn sm" onClick={() => go(m.pageOfAyah[m.globalOf(surah + 1, 1)])}>
            → {m.quran[surah].name}
          </button>
        ) : (
          <span />
        )}
        {surah > 1 && (
          <button className="btn sm" onClick={() => go(m.pageOfAyah[m.globalOf(surah - 1, 1)])}>
            {m.quran[surah - 2].name} ←
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------- reader ----------------

export function Reader({ m, start, mode, onClose }: { m: Mushaf; start: number; mode: 'read' | 'hifz'; onClose: () => void }) {
  const [q, setQ] = useQuranPrefs();
  const [page, setPage] = useState(start);
  const [chrome, setChrome] = useState(true);
  const [settings, setSettings] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [veil, setVeil] = useState(mode === 'hifz');
  const hifz = useHifz();
  const player = usePlayer();
  const host = useRef<HTMLDivElement>(null);
  const box = useBox(host);
  const hostW = box.w;
  const colors = themeColors(q.theme, q.custom);
  // In page-turn mode the whole page must fit between the top and bottom bars (nothing may cover the last line).
  const fitW = q.view === 'flip' ? Math.min(hostW, 720, box.h / PAGE_RATIO) : Math.min(hostW, 720);
  const width = Math.round(Math.max(240, fitW) * (q.view === 'text' ? 1 : q.zoom));

  // Bars get out of the way while reading; tap the middle of the page to bring them back.
  useEffect(() => {
    if (!chrome || settings || sel != null) return;
    const t = setTimeout(() => setChrome(false), 3500);
    return () => clearTimeout(t);
  }, [chrome, settings, sel, page]);
  const following = player.plan?.kind === 'ayahs' && player.current != null;

  const go = useCallback((p: number) => setPage(Math.max(1, Math.min(PAGES, p))), []);

  // bookmark + count the page as read after it has been open for a few seconds
  useEffect(() => {
    setBookmark(page);
    setRevealed(new Set());
    const t = setTimeout(() => markPageRead(page), 6000);
    return () => clearTimeout(t);
  }, [page]);

  // follow the recitation to the next page
  useEffect(() => {
    if (following && player.current) {
      const p = m.pageOfAyah[player.current];
      if (p !== page) setPage(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.current]);

  const hidden = useMemo(() => {
    if (!veil) return undefined;
    const [lo, hi] = m.ayahRange[page - 1];
    const s = new Set<number>();
    for (let g = lo; g <= hi; g++) if (!revealed.has(g)) s.add(g);
    return s;
  }, [veil, page, revealed, m]);

  const onAyah = (g: number) => {
    if (veil && hidden?.has(g)) {
      setRevealed(new Set([...revealed, g]));
      return;
    }
    setSel(g);
  };

  const [lo] = m.ayahRange[page - 1];
  const [s0] = m.keyOf(lo);
  const active = sel ?? player.current;
  const entry = hifz[page];

  return createPortal(
    <div className="reader" style={{ background: colors.bg }}>
      <div className={`reader-top ${chrome ? '' : 'hide'}`} style={{ color: colors.fg }}>
        <button className="icon-btn" onClick={onClose} aria-label="رجوع">
          <Icon name="back" size={20} />
        </button>
        <div className="grow" style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: "'Amiri', serif", fontSize: 18 }}>سورة {m.quran[s0 - 1].name}</div>
          <div style={{ fontSize: 11, opacity: 0.7 }}>
            الجزء {toArabicDigits(m.juzOfPage(page))} · صفحة {toArabicDigits(page)}
          </div>
        </div>
        <button className="icon-btn" onClick={() => setSettings(true)} aria-label="إعدادات">
          <Icon name="settings" size={20} />
        </button>
      </div>

      <div
        ref={host}
        className="reader-body"
        style={{ overflowX: q.zoom > 1 && q.view !== 'text' ? 'auto' : 'hidden', paddingBottom: player.plan ? 150 : 84 }}
        onClick={(e) => {
          // tapping empty space around the page (scroll/text views) toggles the bars too
          if (q.view !== 'flip' && e.target === e.currentTarget) setChrome(!chrome);
        }}
      >
        {q.view === 'flip' && (
          <FlipView m={m} page={page} go={go} width={width} q={q} colors={colors} active={active} hidden={hidden} onAyah={onAyah} onTapCenter={() => setChrome(!chrome)} />
        )}
        {q.view === 'scroll' && <ScrollView m={m} page={page} onVisible={setPage} width={width} colors={colors} active={active} hidden={hidden} onAyah={onAyah} />}
        {q.view === 'text' && <TextView m={m} page={page} q={q} colors={colors} active={active} onAyah={onAyah} go={go} />}
      </div>

      <div className={`reader-bottom ${chrome ? '' : 'hide'}`}>
        {mode === 'hifz' ? (
          <div className="row wrap" style={{ justifyContent: 'center', gap: 8 }}>
            <button className="btn sm" onClick={() => (setVeil(!veil), setRevealed(new Set()))}>
              {veil ? '👁 إظهار الكل' : '🙈 اختبرني (إخفاء)'}
            </button>
            <button
              className="btn sm teal"
              onClick={() => {
                const [a, b] = m.ayahRange[page - 1];
                playPlan({ kind: 'ayahs', reciterId: q.reciterId, from: a, to: b, ayahRepeat: 3, rangeRepeat: 3, gapSec: 1, rate: 1, title: `حفظ صفحة ${page}` });
              }}
            >
              🔁 تكرار الصفحة
            </button>
            <button
              className="btn sm primary"
              onClick={async () => {
                if (entry?.status === 'memorized') {
                  await reviewed(page);
                  toast('✔ راجعت الصفحة');
                } else {
                  await setHifz(page, 'memorized');
                  toast('ما شاء الله ✨ اتسجلت محفوظة');
                }
              }}
            >
              {entry?.status === 'memorized' ? '✔ راجعتها' : '✔ حفظتها'}
            </button>
          </div>
        ) : (
          <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
            <button className="btn sm" onClick={() => go(page + 1)} aria-label="الصفحة التالية">
              ← التالية
            </button>
            <button
              className="btn sm teal"
              onClick={() => {
                const [a, b] = m.ayahRange[page - 1];
                playPlan({ kind: 'ayahs', reciterId: q.reciterId, from: a, to: Math.max(b, Math.min(6236, b)), ayahRepeat: 1, rangeRepeat: 1, gapSec: 0, rate: 1, title: `صفحة ${page}` });
              }}
            >
              <Icon name="play" size={14} /> استمع للصفحة
            </button>
            <button className="btn sm" onClick={() => go(page - 1)} aria-label="الصفحة السابقة">
              السابقة →
            </button>
          </div>
        )}
      </div>

      {settings && <ReadingSettings q={q} set={setQ} onClose={() => setSettings(false)} />}
      {sel != null && (
        <AyahSheet
          m={m}
          g={sel}
          q={q}
          onClose={() => setSel(null)}
          onHifz={async () => {
            await setHifz(m.pageOfAyah[sel], 'learning');
            toast('🧠 اتضافت لخطة الحفظ');
          }}
        />
      )}
    </div>,
    document.body,
  );
}
