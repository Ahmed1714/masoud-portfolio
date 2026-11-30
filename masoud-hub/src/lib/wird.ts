import { useLiveQuery } from 'dexie-react-hooks';
import { getKV, setKV, today } from '../db';
import { getSettingsSync } from './settings';

/** Reading progress stored by Mushaf page (1..604). */
export interface WirdState {
  page: number; // bookmark: last page opened for reading
  khatma: number[]; // pages read in the current khatma
  khatmas: number;
}

export async function getWird(): Promise<WirdState> {
  return getKV<WirdState>('wird', { page: 1, khatma: [], khatmas: 0 });
}

/** Marks a page as read today (counts once per day) and advances the khatma. */
export async function markPageRead(page: number) {
  const day = `wird:${today()}`;
  const readToday = await getKV<number[]>(day, []);
  if (!readToday.includes(page)) await setKV(day, [...readToday, page]);
  const w = await getWird();
  const khatma = w.khatma.includes(page) ? w.khatma : [...w.khatma, page];
  if (khatma.length >= 604) await setKV('wird', { page: 1, khatma: [], khatmas: w.khatmas + 1 });
  else await setKV('wird', { ...w, khatma, page });
}

export async function setBookmark(page: number) {
  const w = await getWird();
  await setKV('wird', { ...w, page });
}

export function useWirdProgress() {
  const w = useLiveQuery(() => getWird(), []);
  const todayPages = useLiveQuery(() => getKV<number[]>(`wird:${today()}`, []), []) ?? [];
  const target = getSettingsSync().quran.wirdPages;
  return { w, todayPages, target };
}

// ---------------- memorization (hifz) ----------------

export type HifzStatus = 'learning' | 'memorized';
export interface HifzEntry {
  page: number;
  status: HifzStatus;
  updated: number;
  reviews: number;
  lastReview?: number;
}

export async function getHifz(): Promise<Record<number, HifzEntry>> {
  return getKV<Record<number, HifzEntry>>('hifz', {});
}

export async function setHifz(page: number, status: HifzStatus | null) {
  const h = await getHifz();
  if (status === null) delete h[page];
  else h[page] = { page, status, updated: Date.now(), reviews: h[page]?.reviews ?? 0, lastReview: h[page]?.lastReview };
  await setKV('hifz', h);
}

export async function reviewed(page: number) {
  const h = await getHifz();
  if (h[page]) h[page] = { ...h[page], reviews: h[page].reviews + 1, lastReview: Date.now() };
  await setKV('hifz', h);
}

/** Spaced review: 1, 3, 7, 14, 30 days after each successful review. */
export function isDue(e: HifzEntry) {
  if (e.status !== 'memorized') return false;
  const gaps = [1, 3, 7, 14, 30];
  const gap = gaps[Math.min(e.reviews, gaps.length - 1)] * 86400000;
  return Date.now() - (e.lastReview ?? e.updated) >= gap;
}

export const useHifz = () => useLiveQuery(() => getHifz(), []) ?? {};

