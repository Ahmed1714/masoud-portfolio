import { getKV, setKV } from '../db';

export type AIProvider = 'claude' | 'openai' | 'gemini';
export type QuranTheme = 'night' | 'sepia' | 'white' | 'black' | 'green' | 'custom';
export type ArabicFont = 'amiri-quran' | 'amiri' | 'naskh' | 'cairo';

export const ARABIC_FONTS: { id: ArabicFont; label: string; css: string }[] = [
  { id: 'amiri-quran', label: 'أميري قرآن', css: "'Amiri Quran', 'Amiri', serif" },
  { id: 'amiri', label: 'أميري', css: "'Amiri', serif" },
  { id: 'naskh', label: 'نسخ', css: "'Noto Naskh Arabic', serif" },
  { id: 'cairo', label: 'القاهرة', css: "'Cairo', sans-serif" },
];
export const fontCss = (id: ArabicFont) => (ARABIC_FONTS.find((f) => f.id === id) ?? ARABIC_FONTS[0]).css;

export const READING_THEMES: { id: QuranTheme; label: string; bg: string; fg: string; hl: string }[] = [
  { id: 'night', label: 'ليلي', bg: '#121212', fg: '#efe8da', hl: 'rgba(252,204,0,.22)' },
  { id: 'sepia', label: 'مصحف', bg: '#f6ecd4', fg: '#2a2013', hl: 'rgba(61,216,203,.32)' },
  { id: 'white', label: 'أبيض', bg: '#ffffff', fg: '#111111', hl: 'rgba(252,204,0,.35)' },
  { id: 'black', label: 'أسود', bg: '#000000', fg: '#fccc00', hl: 'rgba(61,216,203,.25)' },
  { id: 'green', label: 'أخضر', bg: '#0f2a22', fg: '#f3ead2', hl: 'rgba(252,204,0,.22)' },
];
export function themeColors(theme: QuranTheme, custom: { bg: string; fg: string; hl: string }) {
  if (theme === 'custom') return custom;
  const t = READING_THEMES.find((x) => x.id === theme) ?? READING_THEMES[0];
  return { bg: t.bg, fg: t.fg, hl: t.hl };
}

export interface Settings {
  name: string;
  currency: string;
  ai: {
    provider: AIProvider;
    claudeKey: string;
    claudeModel: string;
    openaiKey: string;
    openaiModel: string;
    geminiKey: string;
    geminiModel: string;
    /** Speech-to-text for long recordings (Claude has no audio input). */
    transcriber: 'auto' | 'gemini' | 'openai';
    openaiTranscribeModel: string;
  };
  notion: {
    token: string;
    parentPageId: string;
    autoSync: boolean;
    dbs: Partial<Record<'tasks' | 'journal' | 'expenses' | 'ideas' | 'content', string>>;
  };
  quran: {
    khatmaDays: number;
    fontSize: number;
    /** 'flip' = one page at a time with a page-turn, 'scroll' = pages stacked vertically, 'text' = flowing text */
    view: 'flip' | 'scroll' | 'text';
    transition: 'curl' | 'slide' | 'none';
    theme: QuranTheme;
    custom: { bg: string; fg: string; hl: string };
    zoom: number; // 1 = fit width
    textFont: ArabicFont;
    reciterId: string;
    wirdPages: number; // pages per day
  };
  azkar: { font: ArabicFont; size: number; theme: QuranTheme; custom: { bg: string; fg: string; hl: string } };
  expenseCategories: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  name: 'مسعود',
  currency: 'EGP',
  ai: {
    provider: 'claude',
    claudeKey: '',
    claudeModel: 'claude-opus-5-5',
    openaiKey: '',
    openaiModel: 'gpt-5-mini',
    geminiKey: '',
    geminiModel: 'gemini-2.5-flash',
    transcriber: 'auto',
    openaiTranscribeModel: 'gpt-4o-transcribe',
  },
  notion: { token: '', parentPageId: '', autoSync: true, dbs: {} },
  quran: {
    khatmaDays: 30,
    fontSize: 26,
    view: 'flip',
    transition: 'curl',
    theme: 'sepia',
    custom: { bg: '#fbf5e6', fg: '#1d1d1d', hl: 'rgba(252,204,0,.35)' },
    zoom: 1,
    textFont: 'amiri-quran',
    reciterId: 'husary_muallim',
    wirdPages: 20,
  },
  azkar: { font: 'amiri', size: 22, theme: 'night', custom: { bg: '#121212', fg: '#efe8da', hl: 'rgba(252,204,0,.22)' } },
  expenseCategories: ['أكل', 'مواصلات', 'فواتير', 'شغل/أدوات', 'اشتراكات', 'بيت', 'صحة', 'صدقة', 'ترفيه', 'أخرى'],
};

let cache: Settings | null = null;
const subs = new Set<(s: Settings) => void>();

function merge(s: Partial<Settings>): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    ai: { ...DEFAULT_SETTINGS.ai, ...(s.ai ?? {}) },
    notion: { ...DEFAULT_SETTINGS.notion, ...(s.notion ?? {}), dbs: { ...(s.notion?.dbs ?? {}) } },
    quran: { ...DEFAULT_SETTINGS.quran, ...(s.quran ?? {}) },
    azkar: { ...DEFAULT_SETTINGS.azkar, ...(s.azkar ?? {}) },
  };
}

export async function loadSettings(): Promise<Settings> {
  if (cache) return cache;
  cache = merge(await getKV<Partial<Settings>>('settings', {}));
  return cache;
}

export function getSettingsSync(): Settings {
  return cache ?? DEFAULT_SETTINGS;
}

export async function saveSettings(next: Settings) {
  cache = merge(next);
  await setKV('settings', cache);
  subs.forEach((fn) => fn(cache!));
}

export function subscribeSettings(fn: (s: Settings) => void) {
  subs.add(fn);
  return () => subs.delete(fn);
}
