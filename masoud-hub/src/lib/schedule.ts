/**
 * Task occurrences (one-off and repeating) and reminder notifications.
 * Reminders are re-planned for the next 14 days whenever tasks change and when
 * the app opens, so repeating tasks and "a day before" reminders always line up.
 */
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { db, getKV, onChange, setKV, type Repeat, type Task } from '../db';

export const REPEAT_LABEL: Record<Repeat, string> = {
  none: 'مرة واحدة',
  daily: 'كل يوم',
  workdays: 'أيام الشغل (أحد–خميس)',
  weekly: 'كل أسبوع',
  monthly: 'كل شهر',
};

export const REMINDER_OPTIONS: { min: number; label: string }[] = [
  { min: 0, label: 'في وقتها' },
  { min: 15, label: 'قبلها بربع ساعة' },
  { min: 60, label: 'قبلها بساعة' },
  { min: 180, label: 'قبلها ب٣ ساعات' },
  { min: 1440, label: 'قبلها بيوم' },
];

export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (s: string) => new Date(s + 'T00:00:00');

/** Does the task happen on this day? */
export function occursOn(t: Task, day: string): boolean {
  if (t.deleted) return false;
  const rep = t.repeat ?? 'none';
  if (rep === 'none') return t.due ? t.due === day : false;
  if (t.due && day < t.due) return false;
  const d = parse(day);
  const start = t.due ? parse(t.due) : d;
  if (rep === 'daily') return true;
  if (rep === 'workdays') return d.getDay() <= 4; // Sunday..Thursday
  if (rep === 'weekly') return d.getDay() === start.getDay();
  if (rep === 'monthly') return d.getDate() === start.getDate();
  return false;
}

export function isDoneOn(t: Task, day: string) {
  return (t.repeat ?? 'none') === 'none' ? t.status === 'done' : (t.doneDates ?? []).includes(day);
}

/** Tasks for a given day (timed ones first, by time), plus undated open one-off tasks when asked. */
export function agenda(tasks: Task[], day: string): Task[] {
  return tasks
    .filter((t) => occursOn(t, day))
    .sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99') || a.priority - b.priority);
}

// ---------------- notifications ----------------

const native = Capacitor.isNativePlatform();
const BASE = 100000; // our notification ids live in 100000..199999

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function detail(t: Task, when: Date) {
  const lines: string[] = [];
  if (t.time) lines.push(`🕒 ${when.toLocaleDateString('ar-EG', { weekday: 'long' })} ${t.time}`);
  if (t.project) lines.push(`📁 ${t.project}`);
  if (t.notes) lines.push(t.notes);
  const open = (t.checklist ?? []).filter((c) => !c.d);
  if (open.length) lines.push(open.map((c) => `☐ ${c.t}`).join('\n'));
  return lines.join('\n');
}

export interface AgendaPrefs {
  enabled: boolean;
  time: string; // HH:mm for the morning summary
}

export async function getAgendaPrefs() {
  return getKV<AgendaPrefs>('agendaPrefs', { enabled: true, time: '08:00' });
}
export async function setAgendaPrefs(p: AgendaPrefs) {
  await setKV('agendaPrefs', p);
  planReminders();
}

let planning: Promise<void> | null = null;

export function planReminders(): Promise<void> {
  if (!native) return Promise.resolve();
  planning ??= doPlan().finally(() => (planning = null));
  return planning;
}

async function doPlan() {
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') return;
  await LocalNotifications.createChannel({ id: 'tasks', name: 'المهام والتذكيرات', importance: 5, vibration: true }).catch(() => {});
  const pending = await LocalNotifications.getPending();
  const ours = pending.notifications.filter((n) => n.id >= BASE && n.id < BASE * 2);
  if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) });

  const tasks = (await db.tasks.toArray()).filter((t) => !t.deleted);
  const now = Date.now();
  const out: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [];
  const used = new Set<number>();
  const id = (key: string) => {
    let n = BASE + (hash(key) % (BASE - 1));
    while (used.has(n)) n = n + 1 >= BASE * 2 ? BASE : n + 1;
    used.add(n);
    return n;
  };

  for (let i = 0; i < 15; i++) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + i);
    const ds = ymd(day);
    const list = agenda(tasks, ds).filter((t) => !isDoneOn(t, ds));
    for (const t of list) {
      if (!t.time || !t.reminders?.length) continue;
      const [h, m] = t.time.split(':').map(Number);
      const at = new Date(day);
      at.setHours(h, m, 0, 0);
      for (const before of t.reminders) {
        const fire = new Date(at.getTime() - before * 60000);
        if (fire.getTime() <= now + 5000) continue;
        const label = before === 0 ? 'دلوقتي' : before === 1440 ? 'بكرة' : REMINDER_OPTIONS.find((r) => r.min === before)?.label ?? '';
        const body = detail(t, at);
        out.push({
          id: id(`${t.id}|${ds}|${before}`),
          title: `${t.priority === 1 ? '🔴 ' : ''}${t.title}${label ? ` — ${label}` : ''}`,
          body: body.split('\n')[0] || 'تذكير بالمهمة',
          largeBody: body,
          summaryText: 'Masoud Hub',
          channelId: 'tasks',
          schedule: { at: fire, allowWhileIdle: true },
          extra: { route: 'tasks', taskId: t.id },
        });
      }
    }
  }

  // Morning summary of the day's schedule
  const ap = await getAgendaPrefs();
  if (ap.enabled) {
    const [h, m] = ap.time.split(':').map(Number);
    for (let i = 0; i < 7; i++) {
      const day = new Date();
      day.setDate(day.getDate() + i);
      day.setHours(h, m, 0, 0);
      if (day.getTime() <= now) continue;
      const list = agenda(tasks, ymd(day)).filter((t) => !isDoneOn(t, ymd(day)));
      if (!list.length) continue;
      out.push({
        id: id(`agenda|${ymd(day)}`),
        title: `☀️ جدول النهارده — ${list.length} ${list.length === 1 ? 'مهمة' : 'مهام'}`,
        body: list.map((t) => `${t.time ? t.time + ' ' : ''}${t.title}`).slice(0, 3).join(' · '),
        largeBody: list.map((t) => `${t.time ? t.time + '  ' : '•  '}${t.title}`).join('\n'),
        summaryText: 'Masoud Hub',
        channelId: 'tasks',
        schedule: { at: day, allowWhileIdle: true },
        extra: { route: 'tasks' },
      });
    }
  }

  out.sort((a, b) => +a.schedule!.at! - +b.schedule!.at!);
  if (out.length) await LocalNotifications.schedule({ notifications: out.slice(0, 60) });
}

export async function requestReminderPermission(): Promise<boolean> {
  if (!native) return false;
  const p = await LocalNotifications.requestPermissions();
  if (p.display === 'granted') planReminders();
  return p.display === 'granted';
}

export async function initReminders() {
  if (!native) return;
  LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    const route = a.notification.extra?.route;
    if (route) location.hash = `#/${route}`;
  });
  let t: ReturnType<typeof setTimeout> | undefined;
  onChange(() => {
    clearTimeout(t);
    t = setTimeout(() => planReminders(), 1500);
  });
  planReminders();
}
