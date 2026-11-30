/**
 * Reciters and Quran radio. Ayah-by-ayah audio comes from everyayah.com, with a
 * second source where one exists (cdn.islamic.network) tried automatically if the
 * first fails. Full-surah files and radio stations come from mp3quran.net.
 */
export interface Reciter {
  id: string;
  name: string;
  note?: string;
  /** everyayah.com folder (files SSSAAA.mp3) */
  everyayah: string;
  /** cdn.islamic.network edition (files by global ayah number) */
  islamic?: string;
  /** words to find this reciter in mp3quran's list (full surahs) */
  mp3quran: { name: string; moshaf?: string; fallback?: string };
}

export const RECITERS: Reciter[] = [
  {
    id: 'husary_muallim',
    name: 'الحصري — المصحف المعلّم',
    note: 'للحفظ: الشيخ يقرأ والفراغ بعد كل آية للترديد',
    everyayah: 'Husary_Muallim_128kbps',
    mp3quran: { name: 'الحصري', moshaf: 'المعلم' },
  },
  {
    id: 'husary',
    name: 'محمود خليل الحصري — مرتّل',
    everyayah: 'Husary_128kbps',
    islamic: 'ar.husary',
    mp3quran: { name: 'الحصري', moshaf: 'مرتل', fallback: 'https://server13.mp3quran.net/husr/' },
  },
  {
    id: 'dosari',
    name: 'ياسر الدوسري',
    everyayah: 'Yasser_Ad-Dussary_128kbps',
    mp3quran: { name: 'الدوسري', fallback: 'https://server11.mp3quran.net/yasser/' },
  },
  {
    id: 'alafasy',
    name: 'مشاري راشد العفاسي',
    everyayah: 'Alafasy_128kbps',
    islamic: 'ar.alafasy',
    mp3quran: { name: 'العفاسي', fallback: 'https://server8.mp3quran.net/afs/' },
  },
  {
    id: 'abdulbasit',
    name: 'عبد الباسط عبد الصمد — مرتّل',
    everyayah: 'Abdul_Basit_Murattal_192kbps',
    islamic: 'ar.abdulbasitmurattal',
    mp3quran: { name: 'عبد الباسط', moshaf: 'مرتل', fallback: 'https://server7.mp3quran.net/basit/' },
  },
];

export const reciterById = (id: string) => RECITERS.find((r) => r.id === id) ?? RECITERS[0];

const pad = (n: number) => String(n).padStart(3, '0');

/** Candidate URLs for one ayah, best first. */
export function ayahUrls(r: Reciter, surah: number, ayah: number, global: number): string[] {
  const out = [`https://everyayah.com/data/${r.everyayah}/${pad(surah)}${pad(ayah)}.mp3`];
  if (r.islamic) out.push(`https://cdn.islamic.network/quran/audio/128/${r.islamic}/${global}.mp3`);
  return out;
}

// ---------------- mp3quran (full surahs + radio) ----------------

interface Mp3QuranMoshaf {
  name: string;
  server: string;
  surah_list: string;
}
interface Mp3QuranReciter {
  name: string;
  moshaf: Mp3QuranMoshaf[];
}

let recitersCache: Promise<Mp3QuranReciter[]> | null = null;
function mp3quranReciters() {
  recitersCache ??= fetch('https://mp3quran.net/api/v3/reciters?language=ar')
    .then((r) => r.json())
    .then((j) => j.reciters as Mp3QuranReciter[])
    .catch(() => {
      recitersCache = null;
      return [];
    });
  return recitersCache;
}

/** URL of a full-surah recording (for long background listening), or null if unavailable. */
export async function surahUrl(r: Reciter, surah: number): Promise<string | null> {
  const list = await mp3quranReciters();
  const rec = list.find((x) => x.name.includes(r.mp3quran.name) && x.moshaf.some((m) => !r.mp3quran.moshaf || m.name.includes(r.mp3quran.moshaf)));
  const m = rec?.moshaf.find((x) => !r.mp3quran.moshaf || x.name.includes(r.mp3quran.moshaf)) ?? rec?.moshaf[0];
  if (m && m.surah_list.split(',').map(Number).includes(surah)) return `${m.server.replace(/\/?$/, '/')}${pad(surah)}.mp3`;
  return r.mp3quran.fallback ? `${r.mp3quran.fallback}${pad(surah)}.mp3` : null;
}

export interface Radio {
  name: string;
  url: string;
}

/** Quran Radio from Cairo first, then mp3quran's stations. */
export const CAIRO_RADIO: Radio = { name: 'إذاعة القرآن الكريم من القاهرة', url: 'https://stream.radiojar.com/8s5u5tpdtwzuv' };

const FALLBACK_RADIOS: Radio[] = [
  CAIRO_RADIO,
  { name: 'إذاعة الشيخ مشاري العفاسي', url: 'https://backup.qurango.net/radio/mishary_alafasi' },
  { name: 'إذاعة الشيخ ياسر الدوسري', url: 'https://backup.qurango.net/radio/yasser_aldosari' },
  { name: 'إذاعة الشيخ محمود خليل الحصري', url: 'https://backup.qurango.net/radio/mahmoud_khalil_alhussary' },
  { name: 'إذاعة الشيخ عبد الباسط عبد الصمد', url: 'https://backup.qurango.net/radio/abdulbasit_abdulsamad' },
  { name: 'إذاعة الرقية الشرعية', url: 'https://backup.qurango.net/radio/roqiah' },
];

export async function loadRadios(): Promise<Radio[]> {
  try {
    const j = await (await fetch('https://mp3quran.net/api/v3/radios?language=ar')).json();
    const list = (j.radios as { name: string; url: string }[]).map((r) => ({ name: r.name.trim(), url: r.url }));
    if (list.length) return [CAIRO_RADIO, ...list];
  } catch {
    /* offline or API down */
  }
  return FALLBACK_RADIOS;
}
