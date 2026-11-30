/**
 * Water intake (kept in the app, and written to Health Connect when allowed) and
 * steps read from Android Health Connect — which collects data from the phone and
 * from watch apps such as Samsung Health, Google Fit / Fitbit, Mi Fitness, Huawei Health.
 */
import { Capacitor } from '@capacitor/core';
import { Health } from '@capgo/capacitor-health';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getKV, setKV, today } from '../db';
import { ymd } from './schedule';

export interface HealthPrefs {
  glassMl: number;
  waterGoalMl: number;
  stepsGoal: number;
  waterReminders: boolean;
  remindFrom: number; // hour
  remindTo: number;
  everyHours: number;
  healthConnect: boolean; // user connected Health Connect
}

export const DEFAULT_HEALTH: HealthPrefs = {
  glassMl: 250,
  waterGoalMl: 2500,
  stepsGoal: 8000,
  waterReminders: true,
  remindFrom: 10,
  remindTo: 22,
  everyHours: 2,
  healthConnect: false,
};

export const getHealthPrefs = async () => ({ ...DEFAULT_HEALTH, ...(await getKV<Partial<HealthPrefs>>('healthPrefs', {})) });
export async function setHealthPrefs(p: HealthPrefs) {
  await setKV('healthPrefs', p);
  await planWaterReminders(p);
}

const native = Capacitor.isNativePlatform();

// ---------------- water ----------------

export const waterKey = (day = today()) => `water:${day}`;
export const getWater = (day = today()) => getKV<number>(waterKey(day), 0);

export async function addWater(ml: number) {
  const now = await getWater();
  const next = Math.max(0, now + ml);
  await setKV(waterKey(), next);
  const p = await getHealthPrefs();
  if (ml > 0 && native && p.healthConnect) {
    const end = new Date();
    const start = new Date(end.getTime() - 60000);
    Health.saveSample({ dataType: 'dietaryWater', value: ml / 1000, unit: 'liter', startDate: start.toISOString(), endDate: end.toISOString() }).catch(() => {});
  }
  return next;
}

export async function waterHistory(days = 7) {
  const out: { day: string; ml: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ day: ymd(d), ml: await getWater(ymd(d)) });
  }
  return out;
}

const WATER_BASE = 200000;
export async function planWaterReminders(p?: HealthPrefs) {
  if (!native) return;
  const prefs = p ?? (await getHealthPrefs());
  const pending = await LocalNotifications.getPending();
  const ours = pending.notifications.filter((n) => n.id >= WATER_BASE && n.id < WATER_BASE + 100);
  if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) });
  if (!prefs.waterReminders) return;
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') return;
  await LocalNotifications.createChannel({ id: 'water', name: 'تذكير المية', importance: 3 }).catch(() => {});
  const notes = [];
  for (let h = prefs.remindFrom, i = 0; h <= prefs.remindTo; h += prefs.everyHours, i++) {
    notes.push({
      id: WATER_BASE + i,
      title: '💧 اشرب مية',
      body: `كوباية (${prefs.glassMl} مل) — هدفك ${prefs.waterGoalMl / 1000} لتر النهارده`,
      channelId: 'water',
      schedule: { on: { hour: h, minute: 0 }, allowWhileIdle: true },
      extra: { route: 'health' },
    });
  }
  if (notes.length) await LocalNotifications.schedule({ notifications: notes });
}

// ---------------- steps (Health Connect) ----------------

export async function healthAvailable(): Promise<{ ok: boolean; reason?: string }> {
  if (!native) return { ok: false, reason: 'الخطوات بتشتغل على الموبايل بس' };
  try {
    const r = await Health.isAvailable();
    return { ok: r.available, reason: r.reason };
  } catch (e) {
    return { ok: false, reason: String(e) };
  }
}

export async function connectHealth(): Promise<boolean> {
  const r = await Health.requestAuthorization({ read: ['steps', 'dietaryWater'], write: ['dietaryWater'] });
  const ok = r.readAuthorized.includes('steps');
  const p = await getHealthPrefs();
  await setKV('healthPrefs', { ...p, healthConnect: ok });
  return ok;
}

/** Steps per day for the last N days (oldest first). */
export async function stepsByDay(days = 7): Promise<{ day: string; steps: number }[]> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  const res = await Health.queryAggregated({ dataType: 'steps', startDate: start.toISOString(), endDate: new Date().toISOString(), bucket: 'day', aggregation: 'sum' });
  const map = new Map(res.samples.map((s) => [ymd(new Date(s.startDate)), Math.round(s.values.sum ?? s.value ?? 0)]));
  const out = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    out.push({ day: ymd(d), steps: map.get(ymd(d)) ?? 0 });
  }
  await setKV('stepsCache', out);
  return out;
}

export const cachedSteps = () => getKV<{ day: string; steps: number }[]>('stepsCache', []);
export const openHealthSettings = () => Health.openHealthConnectSettings();
