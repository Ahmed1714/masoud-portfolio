import { useEffect, useState } from 'react';
import { getKV, setKV, today } from '../db';
import { AZKAR, type AzkarCategory, type Zikr } from '../lib/azkar';
import { loadQuran, toArabicDigits, type Surah } from '../lib/quran';
import { ARABIC_FONTS, fontCss, getSettingsSync, READING_THEMES, saveSettings, themeColors, type Settings } from '../lib/settings';
import { attachMushaf, playPlan } from '../lib/player';
import { loadMushaf } from '../lib/mushaf';
import { RECITERS, reciterById, surahUrl } from '../lib/reciters';
import { Sheet, toast } from '../components/ui';
import { Icon } from '../components/brand';

type Progress = Record<string, number[]>;
type A = Settings['azkar'];

function zikrText(z: Zikr, q: Surah[] | null) {
  if (z.text) return z.text;
  if (!z.ayat || !q) return '…';
  const [s, from, to] = z.ayat;
  const verses = q[s - 1].verses
    .filter((v) => v.id >= from && v.id <= to)
    .map((v, i) => {
      const t = i === 0 && z.fromWord ? v.text.split(' ').slice(z.fromWord - 1).join(' ') : v.text;
      return `${t} ﴿${toArabicDigits(v.id)}﴾`;
    });
  return (z.basmala ? `${q[0].verses[0].text}\n` : '') + verses.join(' ');
}

const refOf = (z: Zikr, q: Surah[] | null) =>
  z.ayat && q ? `${q[z.ayat[0] - 1].name} ${toArabicDigits(z.ayat[1])}${z.ayat[2] !== z.ayat[1] ? '–' + toArabicDigits(z.ayat[2]) : ''}` : z.src;

function AzkarSettings({ a, set, onClose }: { a: A; set: (p: Partial<A>) => void; onClose: () => void }) {
  const c = themeColors(a.theme, a.custom);
  return (
    <Sheet title="شكل الأذكار" onClose={onClose}>
      <div className="zikr-sample" style={{ background: c.bg, color: c.fg, fontFamily: fontCss(a.font), fontSize: a.size }}>
        سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ
      </div>
      <label>الخط</label>
      <div className="font-picks">
        {ARABIC_FONTS.map((f) => (
          <button key={f.id} className={`font-pick ${a.font === f.id ? 'on' : ''}`} style={{ fontFamily: f.css }} onClick={() => set({ font: f.id })}>
            <span>الحمد لله</span>
            <small>{f.label}</small>
          </button>
        ))}
      </div>
      <label>الحجم: {a.size}</label>
      <input type="range" min={16} max={40} value={a.size} onChange={(e) => set({ size: Number(e.target.value) })} />
      <label>الألوان</label>
      <div className="swatches">
        {READING_THEMES.map((t) => (
          <button key={t.id} className={`swatch ${a.theme === t.id ? 'on' : ''}`} style={{ background: t.bg, color: t.fg }} onClick={() => set({ theme: t.id })}>
            <span style={{ fontFamily: fontCss(a.font) }}>ذِكر</span>
            <small>{t.label}</small>
          </button>
        ))}
        <button className={`swatch ${a.theme === 'custom' ? 'on' : ''}`} style={{ background: a.custom.bg, color: a.custom.fg }} onClick={() => set({ theme: 'custom' })}>
          <span>🎨</span>
          <small>ألوانك</small>
        </button>
      </div>
      {a.theme === 'custom' && (
        <div className="grid2" style={{ marginTop: 10 }}>
          {(
            [
              ['bg', 'الخلفية'],
              ['fg', 'لون الخط'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="color-pick">
              <input type="color" value={a.custom[k]} onChange={(e) => set({ custom: { ...a.custom, [k]: e.target.value } })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      )}
    </Sheet>
  );
}

function RuqyahPlayer({ cat }: { cat: AzkarCategory }) {
  const [reciterId, setReciter] = useState('alafasy');
  const [loop, setLoop] = useState(cat.id === 'ruqyah-home');
  const play = async () => {
    const m = await loadMushaf();
    attachMushaf(m);
    const list: number[] = [];
    for (const [s, a, b] of cat.play!) for (let x = a; x <= b; x++) list.push(m.globalOf(s, x));
    playPlan({ kind: 'ayahs', reciterId, from: list[0], to: list[list.length - 1], list, ayahRepeat: 1, rangeRepeat: loop ? 0 : 1, gapSec: 0, rate: 1, title: cat.title });
  };
  const baqarah = async () => {
    const url = await surahUrl(reciterById(reciterId), 2);
    if (!url) return toast('مش متاحة للقارئ ده — جرّب قارئ تاني');
    playPlan({ kind: 'stream', url, title: 'سورة البقرة كاملة', subtitle: reciterById(reciterId).name });
  };
  return (
    <div className="card gold">
      <div className="eyebrow">Play · تشغيل</div>
      <select style={{ marginTop: 8 }} value={reciterId} onChange={(e) => setReciter(e.target.value)}>
        {RECITERS.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
      <label className="row" style={{ marginTop: 10, gap: 8 }}>
        <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
        <span>تكرار مستمر (للبيت أو الشغل)</span>
      </label>
      <button className="btn primary block" style={{ marginTop: 10 }} onClick={play}>
        <Icon name="play" size={16} /> شغّل آيات الرقية
      </button>
      {cat.baqarah && (
        <button className="btn block" style={{ marginTop: 8 }} onClick={baqarah}>
          📖 شغّل سورة البقرة كاملة
        </button>
      )}
    </div>
  );
}

export function Azkar() {
  const [cat, setCat] = useState(() => {
    const h = new Date().getHours();
    return h < 5 ? 'sleep' : h < 14 ? 'morning' : h < 21 ? 'evening' : 'sleep';
  });
  const [q, setQ] = useState<Surah[] | null>(null);
  const [prog, setProg] = useState<Progress>({});
  const [a, setA] = useState<A>(getSettingsSync().azkar);
  const [showSettings, setShowSettings] = useState(false);
  const key = `azkar:${today()}`;

  useEffect(() => {
    loadQuran().then(setQ);
    getKV<Progress>(key, {}).then(setProg);
  }, [key]);

  const updateA = (p: Partial<A>) => {
    const s = getSettingsSync();
    const next = { ...s.azkar, ...p };
    setA(next);
    saveSettings({ ...s, azkar: next });
  };

  const category = AZKAR.find((c) => c.id === cat)!;
  const counts = prog[cat] ?? category.items.map(() => 0);
  const done = category.items.filter((z, i) => (counts[i] ?? 0) >= z.count).length;
  const colors = themeColors(a.theme, a.custom);

  const tap = (i: number) => {
    const z = category.items[i];
    const next = [...counts];
    if ((next[i] ?? 0) >= z.count) return;
    next[i] = (next[i] ?? 0) + 1;
    const p = { ...prog, [cat]: next };
    setProg(p);
    setKV(key, p);
    navigator.vibrate?.(next[i] === z.count ? 60 : 12);
    if (next[i] === z.count) {
      const allDone = category.items.every((zz, j) => (next[j] ?? 0) >= zz.count);
      if (allDone) toast(`تقبّل الله ✨ خلصت ${category.title}`);
      else setTimeout(() => document.getElementById(`zikr-${i + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    }
  };

  const reset = () => {
    const p = { ...prog, [cat]: category.items.map(() => 0) };
    setProg(p);
    setKV(key, p);
  };

  return (
    <>
      <div className="azkar-cats">
        {AZKAR.map((c) => {
          const cc = prog[c.id] ?? [];
          const complete = c.items.every((z, i) => (cc[i] ?? 0) >= z.count);
          return (
            <button key={c.id} className={`azkar-cat ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>
              <span className="ic">{c.icon}</span>
              <span>{c.title}</span>
              {complete && <i className="done-dot" />}
            </button>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="row">
          <div className="grow">
            <div style={{ fontWeight: 500 }}>
              {category.icon} {category.title}
            </div>
            <div className="muted">
              {toArabicDigits(done)} من {toArabicDigits(category.items.length)}
            </div>
          </div>
          <button className="btn sm ghost" onClick={() => setShowSettings(true)} aria-label="شكل الأذكار">
            <Icon name="settings" size={16} /> الشكل
          </button>
          <button className="btn sm ghost" onClick={reset}>
            ↺
          </button>
        </div>
        <div className="progress" style={{ marginTop: 8 }}>
          <i style={{ width: `${(done / category.items.length) * 100}%` }} />
        </div>
        {category.intro && <div className="muted" style={{ marginTop: 10 }}>{category.intro}</div>}
      </div>

      {category.play && <RuqyahPlayer key={category.id} cat={category} />}

      {category.items.map((z, i) => {
        const c = counts[i] ?? 0;
        const finished = c >= z.count;
        const ref = refOf(z, q);
        return (
          <div key={i} id={`zikr-${i}`} className="zikr-card" style={{ background: colors.bg, color: colors.fg, opacity: finished ? 0.5 : 1 }}>
            {z.title && <div className="zikr-title">{z.title}</div>}
            <div className="zikr" style={{ fontFamily: z.ayat ? fontCss('amiri-quran') : fontCss(a.font), fontSize: a.size, whiteSpace: 'pre-line' }}>
              {zikrText(z, q)}
            </div>
            {ref && <div className="zikr-src">{ref}</div>}
            <button className={`counter ${finished ? 'done' : ''}`} onClick={() => tap(i)}>
              {finished ? '✓ تم' : `${toArabicDigits(c)} / ${toArabicDigits(z.count)}`}
            </button>
          </div>
        );
      })}
      {showSettings && <AzkarSettings a={a} set={updateA} onClose={() => setShowSettings(false)} />}
    </>
  );
}

