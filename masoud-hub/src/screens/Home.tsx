import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getKV, today } from '../db';
import { fmtMoney } from '../components/ui';
import { go, type Route } from '../router';
import { getSettingsSync } from '../lib/settings';
import { AZKAR } from '../lib/azkar';
import { toArabicDigits } from '../lib/quran';
import { useWirdProgress } from '../lib/wird';
import { TaskEditor, TaskRow } from './Tasks';
import { agenda, isDoneOn } from '../lib/schedule';
import { addWater, cachedSteps, getHealthPrefs, getWater } from '../lib/health';

function HealthMini() {
  const water = useLiveQuery(() => getWater(), []) ?? 0;
  const prefs = useLiveQuery(() => getHealthPrefs(), []);
  const steps = useLiveQuery(() => cachedSteps(), []) ?? [];
  const goal = prefs?.waterGoalMl ?? 2500;
  const todaySteps = steps[steps.length - 1]?.steps;
  return (
    <div className="grid2" style={{ marginTop: 10 }}>
      <div className="card" style={{ marginBottom: 0 }}>
        <div className="row" onClick={() => go('health')}>
          <Icon name="drop" size={16} style={{ color: '#4aa8ff' }} />
          <span className="muted grow">المية</span>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <div className="grow" style={{ fontSize: 18 }} onClick={() => go('health')}>
            {(water / 1000).toFixed(1)}<span className="muted"> / {goal / 1000} لتر</span>
          </div>
          <button className="btn sm primary" onClick={() => addWater(prefs?.glassMl ?? 250)} aria-label="كوباية مية">
            +💧
          </button>
        </div>
        <div className="progress" style={{ marginTop: 8 }}>
          <i style={{ width: `${Math.min(100, (water / goal) * 100)}%` }} />
        </div>
      </div>
      <div className="card" style={{ marginBottom: 0 }} onClick={() => go('health')}>
        <div className="row">
          <Icon name="heart" size={16} style={{ color: 'var(--red)' }} />
          <span className="muted grow">الخطوات</span>
        </div>
        <div style={{ fontSize: 18, marginTop: 6 }}>{todaySteps != null ? todaySteps.toLocaleString('ar-EG') : 'اربط الساعة'}</div>
        <div className="progress" style={{ marginTop: 8 }}>
          <i style={{ width: `${Math.min(100, ((todaySteps ?? 0) / (prefs?.stepsGoal ?? 8000)) * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}
import type { Task } from '../db';
import { Icon, Rule, type IconName } from '../components/brand';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'ليلة هادية';
  if (h < 12) return 'صباح الخير';
  if (h < 17) return 'نهارك سعيد';
  return 'مساء الخير';
}

function hijri() {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  } catch {
    return '';
  }
}

const QUICK: { r: Route; ic: IconName; label: string }[] = [
  { r: 'journal', ic: 'journal', label: 'يومية' },
  { r: 'expenses', ic: 'wallet', label: 'مصروف جديد' },
  { r: 'ideas', ic: 'idea', label: 'فكرة' },
  { r: 'azkar', ic: 'azkar', label: 'أذكار' },
  { r: 'english', ic: 'english', label: 'إنجليزي' },
  { r: 'content', ic: 'content', label: 'محتوى' },
];

export function Home() {
  const s = getSettingsSync();
  const d = today();
  const [editing, setEditing] = useState<Partial<Task> | null>(null);
  const allTasks = useLiveQuery(() => db.tasks.filter((t) => !t.deleted).toArray(), [d]) ?? [];
  const tasks = [
    ...agenda(allTasks, d).filter((t) => !isDoneOn(t, d)),
    ...allTasks.filter((t) => (t.repeat ?? 'none') === 'none' && t.status !== 'done' && (!t.due || t.due < d)),
  ];
  const month = useLiveQuery(
    () =>
      db.expenses
        .filter((e) => !e.deleted && e.type === 'expense' && e.date.startsWith(d.slice(0, 7)) && e.currency === s.currency)
        .toArray()
        .then((l) => l.reduce((a, b) => a + b.amount, 0)),
    [d],
  );
  const wroteToday = useLiveQuery(() => db.journal.where('date').equals(d).filter((j) => !j.deleted).count(), [d]) ?? 0;
  const wordsDue = useLiveQuery(() => db.words.where('nextReview').belowOrEqual(Date.now()).count(), []) ?? 0;
  const { todayPages, target } = useWirdProgress();
  const todayRead = todayPages.length;
  const [azkar, setAzkar] = useState<Record<string, number[]>>({});
  useEffect(() => {
    getKV<Record<string, number[]>>(`azkar:${d}`, {}).then(setAzkar);
  }, [d]);
  const azkarDone = (id: string) => {
    const c = AZKAR.find((x) => x.id === id)!;
    return c.items.every((z, i) => (azkar[id]?.[i] ?? 0) >= z.count);
  };

  return (
    <>
      <div className="hero">
        <div className="eyebrow">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · Cairo</div>
        <div className="big" style={{ marginTop: 8 }}>
          {greeting()} يا <em>{s.name}</em>
        </div>
        <div className="hello" style={{ marginTop: 4 }}>{hijri()}</div>
      </div>

      <div className="grid2">
        <div className="card gold" style={{ marginBottom: 0 }} onClick={() => go('quran')}>
          <div className="muted row" style={{ gap: 6 }}><Icon name="quran" size={16} style={{ color: 'var(--gold)' }} /> الورد</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>
            {toArabicDigits(todayRead)}
            <span className="muted"> / {toArabicDigits(target)} صفحة</span>
          </div>
          <div className="progress" style={{ marginTop: 8 }}>
            <i style={{ width: `${Math.min(100, (todayRead / target) * 100)}%` }} />
          </div>
        </div>
        <div className="card" style={{ marginBottom: 0 }} onClick={() => go('azkar')}>
          <div className="muted row" style={{ gap: 6 }}><Icon name="azkar" size={16} style={{ color: 'var(--teal)' }} /> الأذكار</div>
          <div className="row" style={{ gap: 6, marginTop: 6 }}>
            <span className={`tag ${azkarDone('morning') ? 'teal' : ''}`}>🌅 صباح {azkarDone('morning') ? '✓' : ''}</span>
            <span className={`tag ${azkarDone('evening') ? 'teal' : ''}`}>🌙 مساء {azkarDone('evening') ? '✓' : ''}</span>
          </div>
        </div>
      </div>

      <HealthMini />

      <div className="section-title">
        <span>Today · مهام النهارده ({tasks.length})</span>
        <button className="btn sm ghost" onClick={() => go('tasks')}>
          الكل ←
        </button>
      </div>
      {tasks
        .slice(0, 6)
        .map((t) => (
          <TaskRow key={t.id} t={t} onOpen={setEditing} />
        ))}
      <button className="btn block ghost" style={{ border: '1px dashed var(--border-strong)' }} onClick={() => setEditing({})}>
        + مهمة سريعة
      </button>

      <div className="section-title"><span>Overview · نظرة سريعة</span></div>
      <div className="grid3">
        <div className="stat" onClick={() => go('expenses')}>
          <div className="v" style={{ fontSize: 16 }}>{fmtMoney(month ?? 0, s.currency)}</div>
          <div className="l">مصروف الشهر</div>
        </div>
        <div className="stat" onClick={() => go('journal')}>
          <div className="v">{wroteToday ? '✓' : '—'}</div>
          <div className="l">يومية النهارده</div>
        </div>
        <div className="stat" onClick={() => go('english')}>
          <div className="v">{wordsDue}</div>
          <div className="l">كلمة للمراجعة</div>
        </div>
      </div>

      <div className="section-title"><span>Shortcuts · وصول سريع</span></div>
      <div className="tiles">
        {QUICK.map((q) => (
          <button key={q.r} className="tile" onClick={() => (q.r === 'expenses' ? (location.hash = '#/expenses?new=1') : go(q.r))}>
            <span className="ic"><Icon name={q.ic} size={26} stroke={1.3} /></span>
            {q.label}
          </button>
        ))}
      </div>

      <div className="card" style={{ marginTop: 14 }} onClick={() => go('voice')}>
        <div className="row">
          <div style={{ color: 'var(--gold)' }}><Icon name="mic" size={28} /></div>
          <div className="grow">
            <h3 style={{ margin: 0 }}>قول اللي في دماغك</h3>
            <div className="muted">سجّل من غير حد وحوّله لبوست، رسالة، مهام أو يومية</div>
          </div>
          <Icon name="back" size={18} style={{ color: 'var(--gold)', transform: 'scaleX(-1)' }} />
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: 26 }}>
        <Rule />
        <div className="eyebrow" style={{ color: 'var(--white-dim)' }}>Masoud · Motion Graphics &amp; Animation</div>
      </div>

      {editing && <TaskEditor task={editing.id ? editing : undefined} onClose={() => setEditing(null)} />}
    </>
  );
}
