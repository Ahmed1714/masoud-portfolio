/**
 * Quran audio engine.
 *  - "ayahs": plays a range ayah by ayah with per-ayah repeat, whole-range repeat,
 *    a pause between repeats, speed, and the basmalah before a surah's first ayah.
 *  - "stream": one long source (a full surah or a radio station).
 * On Android it plays through a native media service (lock-screen notification,
 * keeps playing with the screen off or the app in the background); elsewhere it
 * uses an <audio> element.
 */
import { Capacitor } from '@capacitor/core';
import { AudioPlayer } from '@mediagrid/capacitor-native-audio';
import { ayahUrls, reciterById, type Reciter } from './reciters';
import type { Mushaf } from './mushaf';

export interface AyahPlan {
  kind: 'ayahs';
  reciterId: string;
  from: number; // global ayah
  to: number;
  ayahRepeat: number; // 0 = forever
  rangeRepeat: number; // 0 = forever
  gapSec: number;
  rate: number;
  title: string;
  /** explicit sequence of ayahs (e.g. the Ruqyah passages); overrides from..to */
  list?: number[];
}
export interface StreamPlan {
  kind: 'stream';
  url: string;
  title: string;
  subtitle: string;
}
export type Plan = AyahPlan | StreamPlan;

export interface PlayerState {
  plan: Plan | null;
  playing: boolean;
  loading: boolean;
  current: number | null; // global ayah being recited
  ayahRep: number;
  rangeRep: number;
  error?: string;
}

let state: PlayerState = { plan: null, playing: false, loading: false, current: null, ayahRep: 1, rangeRep: 1 };
const subs = new Set<(s: PlayerState) => void>();
const set = (p: Partial<PlayerState>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f(state));
};
export const getPlayer = () => state;
export function subscribePlayer(fn: (s: PlayerState) => void) {
  subs.add(fn);
  fn(state);
  return () => void subs.delete(fn);
}

let mushaf: Mushaf | null = null;
export const attachMushaf = (m: Mushaf) => (mushaf = m);

// ---------------- backends ----------------

interface Backend {
  play(urls: string[], meta: { title: string; artist: string }, rate: number): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  onEnd(fn: () => void): void;
}

class WebBackend implements Backend {
  el = new Audio();
  endFn: () => void = () => {};
  constructor() {
    this.el.addEventListener('ended', () => this.endFn());
  }
  async play(urls: string[], _m: { title: string; artist: string }, rate: number) {
    for (const u of urls) {
      try {
        this.el.src = u;
        this.el.playbackRate = rate;
        await this.el.play();
        return;
      } catch {
        /* try the next source */
      }
    }
    throw new Error('مقدرتش أشغّل الصوت — اتأكد من النت');
  }
  async pause() {
    this.el.pause();
  }
  async resume() {
    await this.el.play();
  }
  async stop() {
    this.el.pause();
    this.el.removeAttribute('src');
  }
  onEnd(fn: () => void) {
    this.endFn = fn;
  }
}

class NativeBackend implements Backend {
  id = 'quran';
  created = false;
  endFn: () => void = () => {};
  async create(url: string, meta: { title: string; artist: string }) {
    await AudioPlayer.create({
      audioId: this.id,
      audioSource: url,
      friendlyTitle: meta.title,
      artistName: meta.artist,
      albumTitle: 'Masoud Hub',
      useForNotification: true,
      showSeekBackward: false,
      showSeekForward: false,
    });
    await AudioPlayer.onAudioEnd({ audioId: this.id }, () => this.endFn());
    await AudioPlayer.initialize({ audioId: this.id });
    this.created = true;
  }
  async play(urls: string[], meta: { title: string; artist: string }, rate: number) {
    let lastErr: unknown;
    for (const url of urls) {
      try {
        if (!this.created) await this.create(url, meta);
        else {
          try {
            await AudioPlayer.changeAudioSource({ audioId: this.id, source: url });
            await AudioPlayer.changeMetadata({ audioId: this.id, friendlyTitle: meta.title, artistName: meta.artist });
          } catch {
            await this.stop();
            await this.create(url, meta);
          }
        }
        if (rate !== 1) await AudioPlayer.setRate({ audioId: this.id, rate }).catch(() => {});
        await AudioPlayer.play({ audioId: this.id });
        return;
      } catch (e) {
        lastErr = e;
        await this.stop();
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error('مقدرتش أشغّل الصوت — اتأكد من النت');
  }
  async pause() {
    await AudioPlayer.pause({ audioId: this.id }).catch(() => {});
  }
  async resume() {
    await AudioPlayer.play({ audioId: this.id }).catch(() => {});
  }
  async stop() {
    if (!this.created) return;
    this.created = false;
    await AudioPlayer.destroy({ audioId: this.id }).catch(() => {});
  }
  onEnd(fn: () => void) {
    this.endFn = fn;
  }
}

const backend: Backend = Capacitor.isNativePlatform() ? new NativeBackend() : new WebBackend();
backend.onEnd(() => advance());

// ---------------- queue logic ----------------

let gapTimer: ReturnType<typeof setTimeout> | undefined;
let pendingBasmalah = false;
let idx = 0; // position in plan.list

const seq = (plan: AyahPlan) => plan.list ?? null;
const firstOf = (plan: AyahPlan) => seq(plan)?.[0] ?? plan.from;
function nextOf(plan: AyahPlan, g: number): number | null {
  const l = seq(plan);
  if (l) return idx < l.length - 1 ? l[++idx] : null;
  return g < plan.to ? g + 1 : null;
}

function reciter(): Reciter {
  return reciterById(state.plan?.kind === 'ayahs' ? state.plan.reciterId : '');
}

async function playAyah(g: number) {
  const plan = state.plan as AyahPlan;
  if (!mushaf) return;
  const [s, a] = mushaf.keyOf(g);
  const r = reciter();
  // Basmalah before a surah's first ayah (not Al-Fatihah, where it is ayah 1, nor At-Tawbah).
  if (a === 1 && s !== 1 && s !== 9 && !pendingBasmalah && state.ayahRep === 1) {
    pendingBasmalah = true;
    set({ current: g, loading: true, error: undefined });
    try {
      await backend.play(ayahUrls(r, 1, 1, 1), { title: 'بسم الله الرحمن الرحيم', artist: r.name }, plan.rate);
      set({ loading: false, playing: true });
      return;
    } catch {
      pendingBasmalah = false; // fall through to the ayah itself
    }
  }
  pendingBasmalah = false;
  set({ current: g, loading: true, error: undefined });
  try {
    await backend.play(ayahUrls(r, s, a, g), { title: `${mushaf.quran[s - 1].name} — آية ${a}`, artist: r.name }, plan.rate);
    set({ loading: false, playing: true });
  } catch (e) {
    set({ loading: false, playing: false, error: e instanceof Error ? e.message : String(e) });
  }
}

function advance() {
  const plan = state.plan;
  if (!plan) return;
  if (plan.kind === 'stream') {
    set({ playing: false });
    return;
  }
  if (pendingBasmalah) {
    // basmalah finished, now the ayah
    playAyah(state.current!);
    return;
  }
  const g = state.current!;
  const next = () => {
    if (plan.ayahRepeat === 0 || state.ayahRep < plan.ayahRepeat) {
      set({ ayahRep: state.ayahRep + 1 });
      return playAyah(g);
    }
    const n = nextOf(plan, g);
    if (n != null) {
      set({ ayahRep: 1 });
      return playAyah(n);
    }
    if (plan.rangeRepeat === 0 || state.rangeRep < plan.rangeRepeat) {
      idx = 0;
      set({ ayahRep: 1, rangeRep: state.rangeRep + 1 });
      return playAyah(firstOf(plan));
    }
    set({ playing: false, current: null });
  };
  clearTimeout(gapTimer);
  if (plan.gapSec > 0) gapTimer = setTimeout(next, plan.gapSec * 1000);
  else next();
}

// ---------------- public API ----------------

export async function playPlan(plan: Plan) {
  clearTimeout(gapTimer);
  pendingBasmalah = false;
  await backend.stop();
  idx = 0;
  set({ plan, ayahRep: 1, rangeRep: 1, playing: false, loading: true, error: undefined, current: null });
  if (plan.kind === 'ayahs') return playAyah(firstOf(plan));
  try {
    await backend.play([plan.url], { title: plan.title, artist: plan.subtitle }, 1);
    set({ loading: false, playing: true });
  } catch (e) {
    set({ loading: false, error: e instanceof Error ? e.message : String(e) });
  }
}

export async function togglePause() {
  if (!state.plan) return;
  if (state.playing) {
    clearTimeout(gapTimer);
    await backend.pause();
    set({ playing: false });
  } else {
    await backend.resume();
    set({ playing: true });
  }
}

export async function stopPlayer() {
  clearTimeout(gapTimer);
  pendingBasmalah = false;
  await backend.stop();
  set({ plan: null, playing: false, loading: false, current: null });
}

export function skip(delta: number) {
  const plan = state.plan;
  if (plan?.kind !== 'ayahs' || state.current == null) return;
  const l = seq(plan);
  let g: number;
  if (l) {
    idx = Math.min(l.length - 1, Math.max(0, idx + delta));
    g = l[idx];
  } else g = Math.min(plan.to, Math.max(plan.from, state.current + delta));
  clearTimeout(gapTimer);
  pendingBasmalah = false;
  set({ ayahRep: 1 });
  playAyah(g);
}
