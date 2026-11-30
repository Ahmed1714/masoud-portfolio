import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Capacitor } from '@capacitor/core';
import { db, deleteRecord, saveRecord, today, type CheckItem, type Repeat, type Task, type TaskStatus } from '../db';
import { Chips, Empty, fmtDate, MicAppend, Sheet, toast } from '../components/ui';
import { Icon } from '../components/brand';
import { agenda, getAgendaPrefs, isDoneOn, REMINDER_OPTIONS, REPEAT_LABEL, requestReminderPermission, setAgendaPrefs, ymd, type AgendaPrefs } from '../lib/schedule';

type Tab = 'today' | 'week' | 'routine' | 'all' | 'done';
const PRI = { 1: 'عالية', 2: 'متوسطة', 3: 'منخفضة' } as const;

/** Complete / un-complete a task for a given day (repeating tasks are tracked per day). */
export async function toggleDone(t: Task, day = today()) {
  if ((t.repeat ?? 'none') === 'none') {
    await saveRecord<Task>('tasks', { ...t, status: t.status === 'done' ? 'todo' : 'done' });
    return;
  }
  const dates = new Set(t.doneDates ?? []);
  if (dates.has(day)) dates.delete(day);
  else dates.add(day);
  await saveRecord<Task>('tasks', { ...t, doneDates: [...dates].sort().slice(-120) });
}

export function TaskRow({ t, onOpen, day = today() }: { t: Task; onOpen: (t: Task) => void; day?: string }) {
  const done = isDoneOn(t, day);
  const overdue = (t.repeat ?? 'none') === 'none' && t.due && !done && t.due < today();
  const list = t.checklist ?? [];
  const checked = list.filter((c) => c.d).length;
  return (
    <div className={`list-item task-row ${done ? 'done' : ''} ${t.priority === 1 ? 'urgent' : ''}`}>
      <button className={`check ${done ? 'on' : ''}`} onClick={() => toggleDone(t, day)} aria-label="تم">
        {done ? '✓' : ''}
      </button>
      <div className="grow" onClick={() => onOpen(t)}>
        <div className="row" style={{ gap: 8 }}>
          {t.time && <span className="task-time">{t.time}</span>}
          <div className="title grow">{t.title}</div>
        </div>
        <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
          {t.priority === 1 && <span className="tag p1">عالية</span>}
          {t.status === 'doing' && !done && <span className="tag teal">شغال عليها</span>}
          {(t.repeat ?? 'none') !== 'none' && <span className="tag">🔁 {REPEAT_LABEL[t.repeat!]}</span>}
          {(t.repeat ?? 'none') === 'none' && t.due && <span className={`tag ${overdue ? 'p1' : ''}`}>📅 {fmtDate(t.due)}</span>}
          {!!t.reminders?.length && t.time && <span className="tag">🔔</span>}
          {list.length > 0 && (
            <span className={`tag ${checked === list.length ? 'teal' : ''}`}>
              ☑ {checked}/{list.length}
            </span>
          )}
          {t.project && <span className="tag">#{t.project}</span>}
          {t.dirty === 1 && <span className="unsynced" title="لسه متزامنتش مع نوشن" />}
        </div>
      </div>
    </div>
  );
}

function ChecklistEditor({ items, onChange }: { items: CheckItem[]; onChange: (c: CheckItem[]) => void }) {
  const [text, setText] = useState('');
  const add = () => {
    if (!text.trim()) return;
    onChange([...items, { t: text.trim(), d: 0 }]);
    setText('');
  };
  return (
    <div className="checklist">
      {items.map((c, i) => (
        <div key={i} className="check-line">
          <button className={`check sm ${c.d ? 'on' : ''}`} onClick={() => onChange(items.map((x, j) => (j === i ? { ...x, d: x.d ? 0 : 1 } : x)))}>
            {c.d ? '✓' : ''}
          </button>
          <input value={c.t} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, t: e.target.value } : x)))} style={{ textDecoration: c.d ? 'line-through' : undefined }} />
          <button className="btn sm ghost danger" onClick={() => onChange(items.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <div className="row">
        <input placeholder="+ بند جديد" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn sm" onClick={add}>
          إضافة
        </button>
      </div>
    </div>
  );
}

export function TaskEditor({ task, onClose }: { task?: Partial<Task>; onClose: () => void }) {
  const [t, setT] = useState<Partial<Task>>(task ?? { status: 'todo', priority: 2, due: today(), repeat: 'none', reminders: [0], checklist: [] });
  const repeating = (t.repeat ?? 'none') !== 'none';
  const save = async () => {
    if (!t.title?.trim()) return toast('اكتب عنوان المهمة');
    if (t.time && t.reminders?.length && Capacitor.isNativePlatform()) await requestReminderPermission();
    await saveRecord<Task>('tasks', {
      id: t.id,
      title: t.title.trim(),
      notes: t.notes,
      status: t.status ?? 'todo',
      priority: t.priority ?? 2,
      due: t.due || undefined,
      time: t.time || undefined,
      reminders: t.time ? (t.reminders ?? []) : [],
      repeat: t.repeat ?? 'none',
      doneDates: t.doneDates,
      checklist: (t.checklist ?? []).filter((c) => c.t.trim()),
      project: t.project?.trim() || undefined,
    });
    toast(t.time && t.reminders?.length ? '✔ اتحفظت وهيجيلك تذكير' : '✔ اتحفظت');
    onClose();
  };
  const toggleReminder = (min: number) => {
    const set = new Set(t.reminders ?? []);
    if (set.has(min)) set.delete(min);
    else set.add(min);
    setT({ ...t, reminders: [...set].sort((a, b) => a - b) });
  };
  return (
    <Sheet title={t.id ? 'تعديل المهمة' : 'مهمة جديدة'} onClose={onClose}>
      <div className="row">
        <input autoFocus placeholder="عايز تعمل إيه؟" value={t.title ?? ''} onChange={(e) => setT({ ...t, title: e.target.value })} />
        <MicAppend value={t.title ?? ''} onChange={(v) => setT({ ...t, title: v })} />
      </div>

      <label>بتتكرر؟</label>
      <Chips options={(Object.keys(REPEAT_LABEL) as Repeat[]).map((id) => ({ id, label: REPEAT_LABEL[id] }))} value={t.repeat ?? 'none'} onChange={(repeat) => setT({ ...t, repeat })} />

      <div className="grid2">
        <div>
          <label>{repeating ? 'تبدأ من' : 'اليوم'}</label>
          <input type="date" value={t.due ?? ''} onChange={(e) => setT({ ...t, due: e.target.value })} />
        </div>
        <div>
          <label>الساعة</label>
          <input type="time" value={t.time ?? ''} onChange={(e) => setT({ ...t, time: e.target.value })} />
        </div>
      </div>

      {t.time && (
        <>
          <label>التذكير (تختار أكتر من واحد)</label>
          <div className="chips" style={{ flexWrap: 'wrap' }}>
            {REMINDER_OPTIONS.map((r) => (
              <button key={r.min} className={`chip ${t.reminders?.includes(r.min) ? 'active' : ''}`} onClick={() => toggleReminder(r.min)}>
                🔔 {r.label}
              </button>
            ))}
          </div>
        </>
      )}

      <label>Checklist · خطوات / بنود</label>
      <ChecklistEditor items={t.checklist ?? []} onChange={(checklist) => setT({ ...t, checklist })} />

      <label>الأولوية</label>
      <Chips options={[1, 2, 3].map((p) => ({ id: String(p), label: PRI[p as 1] }))} value={String(t.priority ?? 2)} onChange={(v) => setT({ ...t, priority: Number(v) as 1 })} />
      {!repeating && (
        <>
          <label>الحالة</label>
          <Chips
            options={[
              { id: 'todo', label: 'لسه' },
              { id: 'doing', label: 'شغال' },
              { id: 'done', label: 'خلصت' },
            ]}
            value={t.status ?? 'todo'}
            onChange={(v) => setT({ ...t, status: v as TaskStatus })}
          />
        </>
      )}
      <label>المشروع</label>
      <input placeholder="مثلاً: عميل X" value={t.project ?? ''} onChange={(e) => setT({ ...t, project: e.target.value })} />
      <label>تفاصيل (بتظهر في التذكير)</label>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <textarea value={t.notes ?? ''} onChange={(e) => setT({ ...t, notes: e.target.value })} />
        <MicAppend value={t.notes ?? ''} onChange={(v) => setT({ ...t, notes: v })} />
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn primary grow" onClick={save}>
          حفظ
        </button>
        {t.id && (
          <button
            className="btn danger"
            onClick={async () => {
              await deleteRecord('tasks', t.id!);
              onClose();
            }}
          >
            حذف
          </button>
        )}
      </div>
    </Sheet>
  );
}

function AgendaSettings({ onClose }: { onClose: () => void }) {
  const [p, setP] = useState<AgendaPrefs | null>(null);
  useEffect(() => {
    getAgendaPrefs().then(setP);
  }, []);
  if (!p) return null;
  return (
    <Sheet title="ملخص اليوم الصبح" onClose={onClose}>
      <div className="muted">كل يوم يجيلك إشعار بجدول اليوم: المهام والروتين بالمواعيد.</div>
      <label className="row" style={{ gap: 8, marginTop: 12 }}>
        <input type="checkbox" checked={p.enabled} onChange={(e) => setP({ ...p, enabled: e.target.checked })} />
        <span>فعّل ملخص اليوم</span>
      </label>
      <label>الساعة</label>
      <input type="time" value={p.time} onChange={(e) => setP({ ...p, time: e.target.value })} />
      <button
        className="btn primary block"
        style={{ marginTop: 14 }}
        onClick={async () => {
          await requestReminderPermission();
          await setAgendaPrefs(p);
          toast('✔ اتحفظ');
          onClose();
        }}
      >
        حفظ
      </button>
    </Sheet>
  );
}

export function Tasks() {
  const [tab, setTab] = useState<Tab>('today');
  const [editing, setEditing] = useState<Partial<Task> | null>(null);
  const [agendaSettings, setAgendaSettings] = useState(false);
  const tasks = useLiveQuery(() => db.tasks.filter((t) => !t.deleted).toArray(), []) ?? [];
  const d = today();

  const todayList = agenda(tasks, d);
  const backlog = tasks.filter((t) => (t.repeat ?? 'none') === 'none' && t.status !== 'done' && (!t.due || t.due < d));
  const doneToday = todayList.filter((t) => isDoneOn(t, d)).length;
  const pct = todayList.length ? Math.round((doneToday / todayList.length) * 100) : 0;

  const week = Array.from({ length: 7 }, (_, i) => {
    const x = new Date();
    x.setDate(x.getDate() + i + 1);
    const ds = ymd(x);
    return { ds, list: agenda(tasks, ds) };
  });

  return (
    <>
      <div className="card gold today-card">
        <div className="row">
          <div className="grow">
            <div className="eyebrow">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}</div>
            <div style={{ fontSize: 22, marginTop: 4 }}>
              خلصت {doneToday} من {todayList.length}
            </div>
          </div>
          <div className="ring" style={{ ['--p' as string]: pct }}>
            <span>{pct}%</span>
          </div>
        </div>
        <div className="row" style={{ marginTop: 10, gap: 8 }}>
          <button className="btn sm primary" onClick={() => setEditing({ status: 'todo', priority: 2, due: d, repeat: 'none', reminders: [0], checklist: [] })}>
            + مهمة
          </button>
          <button className="btn sm" onClick={() => setEditing({ status: 'todo', priority: 2, due: d, repeat: 'daily', reminders: [0], checklist: [], time: '09:00' })}>
            🔁 روتين يومي
          </button>
          <button className="btn sm ghost" onClick={() => setAgendaSettings(true)}>
            ☀️ ملخص الصبح
          </button>
        </div>
      </div>

      <Chips
        options={[
          { id: 'today', label: 'جدول النهارده' },
          { id: 'week', label: 'الأسبوع' },
          { id: 'routine', label: 'الروتين' },
          { id: 'all', label: 'كل المفتوح' },
          { id: 'done', label: 'خلصت' },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div style={{ marginTop: 12 }}>
        {tab === 'today' && (
          <>
            {todayList.length ? (
              <div className="timeline">
                {todayList.map((t) => (
                  <TaskRow key={t.id} t={t} onOpen={setEditing} />
                ))}
              </div>
            ) : (
              <Empty icon="🌿" text="مفيش حاجة متجدولة النهارده" />
            )}
            {backlog.length > 0 && (
              <>
                <div className="section-title">
                  <span>Backlog · متأخرة ومن غير ميعاد</span>
                </div>
                {backlog.map((t) => (
                  <TaskRow key={t.id} t={t} onOpen={setEditing} />
                ))}
              </>
            )}
          </>
        )}
        {tab === 'week' &&
          week.map(({ ds, list }) => (
            <div key={ds}>
              <div className="section-title">
                <span>{fmtDate(ds)}</span>
                <span className="tag">{list.length}</span>
              </div>
              {list.map((t) => (
                <TaskRow key={t.id + ds} t={t} day={ds} onOpen={setEditing} />
              ))}
              {!list.length && <div className="muted" style={{ marginBottom: 6 }}>—</div>}
            </div>
          ))}
        {tab === 'routine' &&
          (tasks.filter((t) => (t.repeat ?? 'none') !== 'none').length ? (
            tasks
              .filter((t) => (t.repeat ?? 'none') !== 'none')
              .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
              .map((t) => <TaskRow key={t.id} t={t} onOpen={setEditing} />)
          ) : (
            <Empty icon="🔁" text="ضيف الحاجات الثابتة اللي بتعملها كل يوم" />
          ))}
        {tab === 'all' &&
          tasks
            .filter((t) => (t.repeat ?? 'none') === 'none' && t.status !== 'done')
            .sort((a, b) => a.priority - b.priority || (a.due ?? '9').localeCompare(b.due ?? '9'))
            .map((t) => <TaskRow key={t.id} t={t} onOpen={setEditing} />)}
        {tab === 'done' &&
          tasks
            .filter((t) => (t.repeat ?? 'none') === 'none' && t.status === 'done')
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .slice(0, 100)
            .map((t) => <TaskRow key={t.id} t={t} onOpen={setEditing} />)}
      </div>
      <button className="fab" onClick={() => setEditing({ status: 'todo', priority: 2, due: d, repeat: 'none', reminders: [0], checklist: [] })} aria-label="مهمة جديدة">
        <Icon name="plus" size={26} />
      </button>
      {editing && <TaskEditor task={editing} onClose={() => setEditing(null)} />}
      {agendaSettings && <AgendaSettings onClose={() => setAgendaSettings(false)} />}
    </>
  );
}

