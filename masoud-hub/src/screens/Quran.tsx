import { useEffect, useMemo, useState } from 'react';
import { Chips, Empty, toast } from '../components/ui';
import { Icon } from '../components/brand';
import { loadMushaf, type Mushaf } from '../lib/mushaf';
import { JUZ_STARTS, toArabicDigits } from '../lib/quran';
import { attachMushaf, playPlan } from '../lib/player';
import { CAIRO_RADIO, loadRadios, RECITERS, reciterById, surahUrl, type Radio } from '../lib/reciters';
import { getSettingsSync, saveSettings } from '../lib/settings';
import { isDue, setHifz, useHifz, useWirdProgress } from '../lib/wird';
import { Reader } from './quran/Reader';

type Tab = 'wird' | 'hifz' | 'listen' | 'radio';

function params() {
  const p = new URLSearchParams(location.hash.split('?')[1] ?? '');
  return { read: Number(p.get('read')) || 0, mode: (p.get('mode') as 'read' | 'hifz') ?? 'read', tab: (p.get('tab') as Tab) || null };
}
function useParams() {
  const [v, setV] = useState(params);
  useEffect(() => {
    const fn = () => setV(params());
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  return v;
}
export const openReader = (page: number, mode: 'read' | 'hifz' = 'read') => (location.hash = `#/quran?read=${page}&mode=${mode}`);

// ---------------- Wird ----------------

function WirdTab({ m }: { m: Mushaf }) {
  const { w, todayPages, target } = useWirdProgress();
  const [q, setQ] = useState('');
  const [per, setPer] = useState(getSettingsSync().quran.wirdPages);
  const page = w?.page ?? 1;
  const khatmaPct = Math.round(((w?.khatma.length ?? 0) / 604) * 100);
  const list = m.quran.filter((s) => !q || s.name.includes(q) || String(s.id) === q || s.transliteration.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="card gold">
        <div className="row">
          <div className="grow">
            <div className="eyebrow">Daily wird</div>
            <div style={{ fontSize: 26, fontWeight: 500, marginTop: 4 }}>
              {toArabicDigits(todayPages.length)} <span className="muted">/ {toArabicDigits(target)} صفحة</span>
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 24, color: 'var(--teal)' }}>{toArabicDigits(w?.khatmas ?? 0)}</div>
            <div className="muted">ختمة</div>
          </div>
        </div>
        <div className="progress" style={{ margin: '10px 0' }}>
          <i style={{ width: `${Math.min(100, (todayPages.length / target) * 100)}%` }} />
        </div>
        <div className="muted">
          الختمة الحالية {toArabicDigits(khatmaPct)}% · الجزء {toArabicDigits(m.juzOfPage(page))}
        </div>
        <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => openReader(page)}>
          <Icon name="quran" size={18} /> كمّل من صفحة {toArabicDigits(page)}
        </button>
        <div className="row" style={{ marginTop: 10 }}>
          <span className="muted grow">وردي اليومي</span>
          <select
            style={{ width: 150 }}
            value={per}
            onChange={(e) => {
              const n = Number(e.target.value);
              setPer(n);
              const s = getSettingsSync();
              saveSettings({ ...s, quran: { ...s.quran, wirdPages: n } });
            }}
          >
            {[2, 4, 5, 10, 20, 40].map((n) => (
              <option key={n} value={n}>
                {n} صفحة{n === 20 ? ' (جزء)' : n === 10 ? ' (حزب)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="section-title">
        <span>Juz · الأجزاء</span>
      </div>
      <div className="chips">
        {JUZ_STARTS.map(([s, a], i) => (
          <button key={i} className="chip" onClick={() => openReader(m.pageOfAyah[m.globalOf(s, a)])}>
            جزء {toArabicDigits(i + 1)}
          </button>
        ))}
      </div>

      <div className="section-title">
        <span>Surahs · السور</span>
      </div>
      <input placeholder="🔍 اسم السورة أو رقمها" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ marginTop: 10 }}>
        {list.map((s) => {
          const p = m.pageOfAyah[m.globalOf(s.id, 1)];
          return (
            <div key={s.id} className="list-item" onClick={() => openReader(p)}>
              <div className="ayah-no" style={{ fontSize: 13, width: 34, height: 34 }}>
                {toArabicDigits(s.id)}
              </div>
              <div className="grow">
                <div className="title" style={{ fontFamily: "'Amiri', serif", fontSize: 19 }}>
                  {s.name}
                </div>
                <div className="muted">
                  {s.type === 'meccan' ? 'مكية' : 'مدنية'} · {toArabicDigits(s.total_verses)} آية
                </div>
              </div>
              <span className="muted">ص {toArabicDigits(p)}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ---------------- Hifz ----------------

function HifzTab({ m }: { m: Mushaf }) {
  const hifz = useHifz();
  const [surah, setSurah] = useState(78);
  const entries = Object.values(hifz).sort((a, b) => a.page - b.page);
  const memorized = entries.filter((e) => e.status === 'memorized');
  const learning = entries.filter((e) => e.status === 'learning');
  const due = memorized.filter(isDue);
  const label = (p: number) => {
    const [s] = m.keyOf(m.ayahRange[p - 1][0]);
    return `صفحة ${toArabicDigits(p)} · ${m.quran[s - 1].name}`;
  };
  return (
    <>
      <div className="grid3">
        <div className="stat">
          <div className="v" style={{ color: 'var(--teal)' }}>{toArabicDigits(memorized.length)}</div>
          <div className="l">صفحة محفوظة</div>
        </div>
        <div className="stat">
          <div className="v">{toArabicDigits(learning.length)}</div>
          <div className="l">بتحفظها</div>
        </div>
        <div className="stat">
          <div className="v" style={{ color: 'var(--gold)' }}>{toArabicDigits(due.length)}</div>
          <div className="l">محتاجة مراجعة</div>
        </div>
      </div>
      <div className="progress" style={{ margin: '12px 0' }}>
        <i style={{ width: `${(memorized.length / 604) * 100}%` }} />
      </div>

      <div className="card gold">
        <h3>ابدأ حفظ جديد</h3>
        <div className="muted">بتفتح الصفحة بصوت الحصري المعلّم: الآية بتتكرر ٣ مرات والصفحة ٣ مرات، وتقدر تخفي الآيات وتختبر نفسك.</div>
        <div className="row" style={{ marginTop: 10 }}>
          <select value={surah} onChange={(e) => setSurah(Number(e.target.value))}>
            {m.quran.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id}. {s.name}
              </option>
            ))}
          </select>
          <button
            className="btn primary"
            onClick={async () => {
              const p = m.pageOfAyah[m.globalOf(surah, 1)];
              if (!hifz[p]) await setHifz(p, 'learning');
              openReader(p, 'hifz');
            }}
          >
            ابدأ
          </button>
        </div>
      </div>

      {due.length > 0 && (
        <>
          <div className="section-title">
            <span>Review · مراجعة النهارده</span>
          </div>
          {due.map((e) => (
            <div key={e.page} className="list-item" onClick={() => openReader(e.page, 'hifz')}>
              <div className="grow">
                <div className="title">{label(e.page)}</div>
                <div className="muted">راجعتها {toArabicDigits(e.reviews)} مرة</div>
              </div>
              <span className="tag p2">راجع</span>
            </div>
          ))}
        </>
      )}

      <div className="section-title">
        <span>Plan · خطة الحفظ</span>
      </div>
      {entries.length === 0 && <Empty icon="🧠" text="اختار سورة وابدأ" />}
      {entries.map((e) => (
        <div key={e.page} className="list-item">
          <div className="grow" onClick={() => openReader(e.page, 'hifz')}>
            <div className="title">{label(e.page)}</div>
            <div className="muted">{e.status === 'memorized' ? '✔ محفوظة' : 'بتحفظها'}</div>
          </div>
          {e.status === 'learning' && (
            <button className="btn sm" onClick={() => openReader(e.page + 1 <= 604 ? e.page : e.page, 'hifz')}>
              كمّل
            </button>
          )}
          <button className="btn sm ghost danger" onClick={() => setHifz(e.page, null)}>
            <Icon name="trash" size={14} />
          </button>
        </div>
      ))}
    </>
  );
}

// ---------------- Listen ----------------

function ListenTab({ m }: { m: Mushaf }) {
  const [reciterId, setReciter] = useState(getSettingsSync().quran.reciterId);
  const [scope, setScope] = useState<'surah' | 'juz' | 'pages'>('surah');
  const [surah, setSurah] = useState(1);
  const [juz, setJuz] = useState(30);
  const [fromPage, setFromPage] = useState(1);
  const [toPage, setToPage] = useState(1);
  const [ayahRep, setAyahRep] = useState(1);
  const [rangeRep, setRangeRep] = useState(1);
  const [gap, setGap] = useState(0);
  const [rate, setRate] = useState(1);
  const r = reciterById(reciterId);

  const range = useMemo((): [number, number, string] => {
    if (scope === 'surah') return [m.globalOf(surah, 1), m.globalOf(surah, m.quran[surah - 1].total_verses), `سورة ${m.quran[surah - 1].name}`];
    if (scope === 'juz') {
      const [s, a] = JUZ_STARTS[juz - 1];
      const end = juz < 30 ? m.globalOf(...JUZ_STARTS[juz]) - 1 : 6236;
      return [m.globalOf(s, a), end, `الجزء ${juz}`];
    }
    const a = Math.min(fromPage, toPage);
    const b = Math.max(fromPage, toPage);
    return [m.ayahRange[a - 1][0], m.ayahRange[b - 1][1], a === b ? `صفحة ${a}` : `الصفحات ${a}–${b}`];
  }, [scope, surah, juz, fromPage, toPage, m]);

  const saveReciter = (id: string) => {
    setReciter(id);
    const s = getSettingsSync();
    saveSettings({ ...s, quran: { ...s.quran, reciterId: id } });
  };

  return (
    <>
      <div className="section-title">
        <span>Reciter · القارئ</span>
      </div>
      {RECITERS.map((x) => (
        <button key={x.id} className={`list-item reciter ${x.id === reciterId ? 'on' : ''}`} style={{ width: '100%', textAlign: 'right' }} onClick={() => saveReciter(x.id)}>
          <div className="grow">
            <div className="title">{x.name}</div>
            {x.note && <div className="muted">{x.note}</div>}
          </div>
          {x.id === reciterId && <Icon name="check" size={18} style={{ color: 'var(--gold)' }} />}
        </button>
      ))}

      <div className="section-title">
        <span>What · تسمع إيه</span>
      </div>
      <Chips
        options={[
          { id: 'surah', label: 'سورة' },
          { id: 'juz', label: 'جزء' },
          { id: 'pages', label: 'صفحات' },
        ]}
        value={scope}
        onChange={setScope}
      />
      <div style={{ marginTop: 10 }}>
        {scope === 'surah' && (
          <select value={surah} onChange={(e) => setSurah(Number(e.target.value))}>
            {m.quran.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id}. {s.name}
              </option>
            ))}
          </select>
        )}
        {scope === 'juz' && (
          <select value={juz} onChange={(e) => setJuz(Number(e.target.value))}>
            {JUZ_STARTS.map((_, i) => (
              <option key={i} value={i + 1}>
                الجزء {i + 1}
              </option>
            ))}
          </select>
        )}
        {scope === 'pages' && (
          <div className="grid2">
            <input type="number" min={1} max={604} value={fromPage} onChange={(e) => setFromPage(Math.max(1, Math.min(604, Number(e.target.value))))} placeholder="من صفحة" />
            <input type="number" min={1} max={604} value={toPage} onChange={(e) => setToPage(Math.max(1, Math.min(604, Number(e.target.value))))} placeholder="لصفحة" />
          </div>
        )}
      </div>

      <div className="section-title">
        <span>Repeat · التكرار</span>
      </div>
      <label className="muted">كل آية تتكرر</label>
      <Chips options={[1, 2, 3, 5, 7, 10, 0].map((n) => ({ id: String(n), label: n ? `${toArabicDigits(n)}×` : '∞' }))} value={String(ayahRep)} onChange={(v) => setAyahRep(Number(v))} />
      <label className="muted" style={{ display: 'block', marginTop: 10 }}>
        المقطع كله يتكرر
      </label>
      <Chips options={[1, 2, 3, 5, 10, 0].map((n) => ({ id: String(n), label: n ? `${toArabicDigits(n)}×` : '∞' }))} value={String(rangeRep)} onChange={(v) => setRangeRep(Number(v))} />
      <div className="grid2" style={{ marginTop: 10 }}>
        <div>
          <label className="muted">سكتة بين التكرار</label>
          <select value={gap} onChange={(e) => setGap(Number(e.target.value))}>
            {[0, 1, 2, 3, 5, 8].map((n) => (
              <option key={n} value={n}>
                {n ? `${n} ثانية` : 'بدون'}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="muted">السرعة</label>
          <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>
            {[0.75, 0.85, 1, 1.15, 1.25].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        className="btn primary block"
        style={{ marginTop: 16 }}
        onClick={() => playPlan({ kind: 'ayahs', reciterId, from: range[0], to: range[1], ayahRepeat: ayahRep, rangeRepeat: rangeRep, gapSec: gap, rate, title: range[2] })}
      >
        <Icon name="play" size={16} /> شغّل {range[2]}
      </button>
      {scope === 'surah' && (
        <button
          className="btn block"
          style={{ marginTop: 8 }}
          onClick={async () => {
            const url = await surahUrl(r, surah);
            if (!url) return toast('التلاوة الكاملة للقارئ ده مش متاحة');
            playPlan({ kind: 'stream', url, title: `سورة ${m.quran[surah - 1].name}`, subtitle: r.name });
          }}
        >
          ♾ تلاوة متواصلة للسورة (تفضل شغالة حتى لو قفلت التطبيق)
        </button>
      )}
    </>
  );
}

// ---------------- Radio ----------------

function RadioTab() {
  const [radios, setRadios] = useState<Radio[]>([CAIRO_RADIO]);
  const [q, setQ] = useState('');
  useEffect(() => {
    loadRadios().then(setRadios);
  }, []);
  const list = radios.filter((r) => !q || r.name.includes(q));
  return (
    <>
      <div className="card gold" onClick={() => playPlan({ kind: 'stream', url: CAIRO_RADIO.url, title: CAIRO_RADIO.name, subtitle: 'بث مباشر' })}>
        <div className="row">
          <div style={{ color: 'var(--gold)' }}>
            <Icon name="social" size={30} />
          </div>
          <div className="grow">
            <div className="eyebrow">Live · بث مباشر</div>
            <h3 style={{ margin: '4px 0 0' }}>{CAIRO_RADIO.name}</h3>
            <div className="muted">بتفضل شغالة في الخلفية والشاشة مقفولة</div>
          </div>
          <Icon name="play" size={22} />
        </div>
      </div>
      <input placeholder="🔍 دوّر على إذاعة أو قارئ" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ marginTop: 10 }}>
        {list.slice(1).map((r) => (
          <div key={r.url} className="list-item" onClick={() => playPlan({ kind: 'stream', url: r.url, title: r.name, subtitle: 'إذاعة' })}>
            <div className="grow title">{r.name}</div>
            <Icon name="play" size={16} />
          </div>
        ))}
      </div>
    </>
  );
}

// ---------------- hub ----------------

export function Quran() {
  const [m, setM] = useState<Mushaf | null>(null);
  const { read, mode, tab: tabParam } = useParams();
  const [tab, setTab] = useState<Tab>(tabParam ?? 'wird');
  useEffect(() => {
    loadMushaf().then((x) => {
      attachMushaf(x);
      setM(x);
    });
  }, []);
  if (!m) return <Empty icon="📖" text="جاري تحميل المصحف…" />;
  if (read) return <Reader key={`${mode}-${read}`} m={m} start={read} mode={mode} onClose={() => history.back()} />;
  return (
    <>
      <div className="seg seg4">
        {(
          [
            ['wird', 'الورد'],
            ['hifz', 'الحفظ'],
            ['listen', 'الاستماع'],
            ['radio', 'الإذاعة'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'wird' && <WirdTab m={m} />}
      {tab === 'hifz' && <HifzTab m={m} />}
      {tab === 'listen' && <ListenTab m={m} />}
      {tab === 'radio' && <RadioTab />}
    </>
  );
}
