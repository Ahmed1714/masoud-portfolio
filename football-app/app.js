'use strict';
{
/* ================= إعدادات ================= */
const API = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
const API2 = 'https://site.api.espn.com/apis/v2/sports/soccer/';

// ترتيب الدوريات = ترتيب الظهور في صفحة اليوم
const LEAGUES = [
  { c: 'uefa.champions', n: 'دوري أبطال أوروبا', s: 'أوروبا', k: 'cup' },
  { c: 'egy.1', n: 'الدوري المصري الممتاز', s: 'مصر', k: 'fav' },
  { c: 'esp.1', n: 'الدوري الإسباني', s: 'إسبانيا', k: 'big' },
  { c: 'eng.1', n: 'الدوري الإنجليزي الممتاز', s: 'إنجلترا', k: 'big' },
  { c: 'ksa.1', n: 'دوري روشن السعودي', s: 'السعودية', k: 'fav' },
  { c: 'tur.1', n: 'الدوري التركي الممتاز', s: 'تركيا', k: 'fav' },
  { c: 'ita.1', n: 'الدوري الإيطالي', s: 'إيطاليا', k: 'big' },
  { c: 'ger.1', n: 'الدوري الألماني', s: 'ألمانيا', k: 'big' },
  { c: 'fra.1', n: 'الدوري الفرنسي', s: 'فرنسا', k: 'big' },
  { c: 'uefa.europa', n: 'الدوري الأوروبي', s: 'أوروبا', k: 'cup' },
  { c: 'uefa.europa.conf', n: 'دوري المؤتمر الأوروبي', s: 'أوروبا', k: 'cup' },
  { c: 'caf.champions', n: 'دوري أبطال أفريقيا', s: 'أفريقيا', k: 'cup' },
  { c: 'caf.confed', n: 'كأس الكونفدرالية الأفريقية', s: 'أفريقيا', k: 'cup' },
  { c: 'afc.champions', n: 'دوري أبطال آسيا للنخبة', s: 'آسيا', k: 'cup' },
  { c: 'esp.copa_del_rey', n: 'كأس ملك إسبانيا', s: 'إسبانيا', k: 'cup' },
  { c: 'esp.super_cup', n: 'كأس السوبر الإسباني', s: 'إسبانيا', k: 'cup' },
  { c: 'eng.fa', n: 'كأس الاتحاد الإنجليزي', s: 'إنجلترا', k: 'cup' },
  { c: 'eng.league_cup', n: 'كأس الرابطة الإنجليزية', s: 'إنجلترا', k: 'cup' },
  { c: 'ita.coppa_italia', n: 'كأس إيطاليا', s: 'إيطاليا', k: 'cup' },
  { c: 'ger.dfb_pokal', n: 'كأس ألمانيا', s: 'ألمانيا', k: 'cup' },
  { c: 'fifa.cwc', n: 'كأس العالم للأندية', s: 'عالمي', k: 'cup' },
  { c: 'fifa.world', n: 'كأس العالم', s: 'عالمي', k: 'cup' },
  { c: 'fifa.friendly', n: 'مباريات ودية دولية', s: 'منتخبات', k: 'cup' },
];
const LG = Object.fromEntries(LEAGUES.map(l => [l.c, l]));
const MAIN = ['egy.1', 'esp.1', 'eng.1', 'ita.1', 'ger.1', 'fra.1', 'ksa.1', 'tur.1', 'uefa.champions'];

// أسماء عربية لأشهر الأندية (الباقي يظهر بالإنجليزي كما يأتي من المصدر)
const AR = {
  'Al Ahly': 'الأهلي', 'Zamalek': 'الزمالك', 'Pyramids FC': 'بيراميدز', 'Pyramids': 'بيراميدز', 'Al Masry': 'المصري', 'Ismaily': 'الإسماعيلي', 'Future FC': 'مودرن سبورت', 'Modern Sport': 'مودرن سبورت', 'ENPPI': 'إنبي', 'Smouha': 'سموحة', 'Al Ittihad Alexandria': 'الاتحاد السكندري', 'Ceramica Cleopatra': 'سيراميكا كليوباترا', 'El Gouna': 'الجونة', 'Ghazl El Mahalla': 'غزل المحلة', 'Talaea El Gaish': 'طلائع الجيش', 'National Bank of Egypt': 'البنك الأهلي', 'ZED FC': 'زد', 'Pharco': 'فاركو', 'Petrojet': 'بتروجت', 'Haras El Hodood': 'حرس الحدود', 'El Mokawloon': 'المقاولون العرب', 'Wadi Degla': 'وادي دجلة', 'Kahraba Ismailia': 'كهرباء الإسماعيلية',
  'Barcelona': 'برشلونة', 'Real Madrid': 'ريال مدريد', 'Atletico Madrid': 'أتلتيكو مدريد', 'Atlético Madrid': 'أتلتيكو مدريد', 'Sevilla': 'إشبيلية', 'Real Betis': 'ريال بيتيس', 'Villarreal': 'فياريال', 'Athletic Club': 'أتلتيك بلباو', 'Real Sociedad': 'ريال سوسيداد', 'Valencia': 'فالنسيا', 'Girona': 'جيرونا', 'Celta Vigo': 'سيلتا فيغو', 'Osasuna': 'أوساسونا', 'Getafe': 'خيتافي', 'Mallorca': 'مايوركا', 'Rayo Vallecano': 'رايو فاييكانو', 'Espanyol': 'إسبانيول', 'Alavés': 'ألافيس', 'Levante': 'ليفانتي', 'Elche': 'إلتشي', 'Real Oviedo': 'ريال أوفييدو',
  'Liverpool': 'ليفربول', 'Manchester City': 'مانشستر سيتي', 'Manchester United': 'مانشستر يونايتد', 'Arsenal': 'آرسنال', 'Chelsea': 'تشيلسي', 'Tottenham Hotspur': 'توتنهام', 'Newcastle United': 'نيوكاسل', 'Aston Villa': 'أستون فيلا', 'West Ham United': 'وست هام', 'Everton': 'إيفرتون', 'Brighton & Hove Albion': 'برايتون', 'Nottingham Forest': 'نوتنغهام فورست', 'Fulham': 'فولهام', 'Brentford': 'برينتفورد', 'Crystal Palace': 'كريستال بالاس', 'Wolverhampton Wanderers': 'وولفرهامبتون', 'AFC Bournemouth': 'بورنموث', 'Leeds United': 'ليدز يونايتد', 'Burnley': 'بيرنلي', 'Sunderland': 'سندرلاند',
  'Al Nassr': 'النصر', 'Al Hilal': 'الهلال', 'Al Ittihad': 'الاتحاد', 'Al Ahli': 'الأهلي السعودي', 'Al Ahli Saudi': 'الأهلي السعودي', 'Al Shabab': 'الشباب', 'Al Ettifaq': 'الاتفاق', 'Al Taawoun': 'التعاون', 'Al Qadsiah': 'القادسية', 'Al Fateh': 'الفتح', 'Al Fayha': 'الفيحاء', 'Al Khaleej': 'الخليج', 'Al Riyadh': 'الرياض', 'Al Kholood': 'الخلود', 'Al Okhdood': 'الأخدود', 'Damac': 'ضمك', 'Al Hazem': 'الحزم', 'Al Najma': 'النجمة', 'NEOM': 'نيوم', 'Neom': 'نيوم',
  'Trabzonspor': 'طرابزون سبور', 'Galatasaray': 'غلطة سراي', 'Fenerbahce': 'فنربخشة', 'Fenerbahçe': 'فنربخشة', 'Besiktas': 'بشكتاش', 'Beşiktaş': 'بشكتاش', 'Istanbul Basaksehir': 'إسطنبول باشاك شهير', 'Başakşehir': 'باشاك شهير', 'Samsunspor': 'سامسون سبور', 'Goztepe': 'غوزتيبي', 'Göztepe': 'غوزتيبي',
  'Bayern Munich': 'بايرن ميونخ', 'Borussia Dortmund': 'بوروسيا دورتموند', 'Bayer Leverkusen': 'باير ليفركوزن', 'RB Leipzig': 'لايبزيغ', 'Eintracht Frankfurt': 'آينتراخت فرانكفورت',
  'Internazionale': 'إنتر ميلان', 'Inter Milan': 'إنتر ميلان', 'AC Milan': 'ميلان', 'Juventus': 'يوفنتوس', 'Napoli': 'نابولي', 'AS Roma': 'روما', 'Roma': 'روما', 'Lazio': 'لاتسيو', 'Atalanta': 'أتالانتا', 'Fiorentina': 'فيورنتينا',
  'Paris Saint-Germain': 'باريس سان جيرمان', 'Marseille': 'مارسيليا', 'Monaco': 'موناكو', 'AS Monaco': 'موناكو', 'Lyon': 'ليون', 'Lille': 'ليل', 'Nice': 'نيس',
  'Egypt': 'مصر', 'Saudi Arabia': 'السعودية', 'Morocco': 'المغرب', 'Spain': 'إسبانيا', 'Portugal': 'البرتغال', 'Argentina': 'الأرجنتين', 'Brazil': 'البرازيل', 'France': 'فرنسا', 'England': 'إنجلترا',
};

// اهتماماتك الافتراضية (تقدر تعدّلها من داخل التطبيق)
const DEF_FAV = {
  teams: [
    { lg: 'egy.1', q: 'al ahly', ar: 'الأهلي', c: '#c8102e' },
    { lg: 'esp.1', q: 'barcelona', ar: 'برشلونة', c: '#a50044' },
    { lg: 'tur.1', q: 'trabzonspor', ar: 'طرابزون سبور', c: '#6d1f3a' },
    { lg: 'ksa.1', q: 'al nassr', ar: 'النصر', c: '#d9a400' },
  ],
  players: [
    { lg: 'tur.1', team: 'trabzonspor', q: 'mohamed salah', ar: 'محمد صلاح' },
  ],
  comps: ['uefa.champions', 'egy.1', 'esp.1', 'ksa.1', 'tur.1'],
};

/* ================= أدوات ================= */
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const low = s => String(s || '').toLowerCase();
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const fTime = d => d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
const fDay = d => d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
const fShort = d => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
const wd = d => d.toLocaleDateString('ar-EG', { weekday: 'short' });
const dayName = off => off === 0 ? 'اليوم' : off === 1 ? 'غداً' : off === -1 ? 'أمس' : null;
const img = (u, cls = '') => u ? `<img src="${esc(u)}" alt="" loading="lazy" class="${cls}" onerror="this.style.visibility='hidden'">` : `<span class="${cls}" style="display:inline-block;width:28px"></span>`;

function load(k, d) { try { const v = localStorage.getItem('mal_' + k); return v ? JSON.parse(v) : d; } catch { return d; } }
function save(k, v) { try { localStorage.setItem('mal_' + k, JSON.stringify(v)); } catch { } if (k === 'fav2' || k === 'ids') syncNative(); }
// داخل تطبيق الأندرويد: نبعت الفرق المفضلة للتطبيق علشان تنبيهات المباريات تشتغل في الخلفية
function syncNative() {
  try { window.Android?.setFavs(JSON.stringify({ teams: FAV.teams.map(t => ({ lg: t.lg, q: t.q, ar: t.ar, id: IDS[t.q]?.id || '' })) })); } catch { }
}
let FAV = load('fav2', DEF_FAV);
const IDS = load('ids', {}); // اسم الفريق => {id, lg}

const cache = new Map();
function get(url, ttl = 55000) {
  const c = cache.get(url);
  if (c && Date.now() - c.t < ttl) return c.p;
  // نسخ ESPN المخزّنة مؤقتاً قد تأتي بدون ترويسة CORS، فنضيف مفتاحاً خاصاً بالتطبيق يتجدد مع مدة الكاش
  const u = url.includes('espn.com') ? url + (url.includes('?') ? '&' : '?') + 'app=mal3abi&t=' + Math.floor(Date.now() / Math.max(ttl, 3e4)) : url;
  const p = fetch(u).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  cache.set(url, { t: Date.now(), p });
  p.catch(() => cache.delete(url));
  return p;
}

const tName = t => { if (!t) return '—'; return AR[t.displayName] || AR[t.shortDisplayName] || AR[t.name] || t.shortDisplayName || t.displayName || t.name || '—'; };
const tLogo = t => t?.logo || t?.logos?.[0]?.href || '';
const scoreOf = s => s == null ? '' : typeof s === 'object' ? (s.displayValue ?? s.value ?? '') : String(s);

/* ================= تحويل بيانات المباراة ================= */
function ev(e, lg) {
  const c = e.competitions?.[0] || {}, cs = c.competitors || [];
  const st = e.status || c.status || {}, ty = st.type || {};
  const side = h => {
    const x = cs.find(z => z.homeAway === h) || cs[h === 'home' ? 0 : 1] || {}, t = x.team || {};
    return { id: t.id, raw: low(t.displayName || t.name), name: tName(t), logo: tLogo(t), score: scoreOf(x.score), win: x.winner };
  };
  const tv = [...(c.broadcasts || []).flatMap(b => b.names || []), ...(c.geoBroadcasts || []).map(g => g.media?.shortName)].filter(Boolean);
  return {
    id: e.id, lg, date: new Date(e.date), state: ty.state || 'pre', detail: ty.shortDetail || ty.detail || '', done: ty.completed,
    clock: st.displayClock, home: side('home'), away: side('away'), venue: c.venue?.fullName || '', tv: [...new Set(tv)],
    note: c.notes?.[0]?.headline || e.season?.slug || '',
  };
}
const favTeamIds = () => FAV.teams.map(t => IDS[t.q]?.id).filter(Boolean);
const isFavTeam = (id, raw) => favTeamIds().includes(String(id)) || FAV.teams.some(t => raw && raw.includes(t.q));
const isFavM = m => isFavTeam(m.home.id, m.home.raw) || isFavTeam(m.away.id, m.away.raw);

function mid(m) {
  if (m.state === 'pre') {
    const pp = /postp|canc|susp|delay/i.test(m.detail);
    return `<span class="tm">${pp ? 'مؤجلة' : fTime(m.date)}</span><small>${pp ? '' : fShort(m.date)}</small>`;
  }
  const lbl = m.state === 'in' ? `<span class="live">${esc(liveLbl(m))}</span>` : `<small>${/pen/i.test(m.detail) ? 'انتهت (ركلات ترجيح)' : 'انتهت'}</small>`;
  return `<b class="sc"><span>${esc(m.home.score)}</span>-<span>${esc(m.away.score)}</span></b>${lbl}`;
}
function liveLbl(m) {
  const d = m.detail || '';
  if (/half/i.test(d) && /ht|half ?time/i.test(d)) return 'استراحة';
  if (/^ht$/i.test(d.trim())) return 'استراحة';
  return m.clock ? 'مباشر ' + m.clock : 'مباشر';
}
const card = (m, showLg) => `<a class="m ${m.state}${isFavM(m) ? ' fav' : ''}" href="#/match/${m.lg}/${m.id}">
  <span class="t h">${img(m.home.logo)}<span class="${m.home.win ? 'w' : ''}">${esc(m.home.name)}</span></span>
  <span class="mid">${mid(m)}</span>
  <span class="t a"><span class="${m.away.win ? 'w' : ''}">${esc(m.away.name)}</span>${img(m.away.logo)}</span>
  ${showLg ? `<span class="meta">${esc(LG[m.lg]?.n || m.lgName || '')}</span>` : ''}</a>`;

/* ================= جلب البيانات ================= */
// المصدر لا يقبل نطاق أيام، فنجلب الشهر/الشهور كاملة ثم نفلتر
async function rangeEvents(lg, from, to) {
  if (lg === EGY) return egyRange(from, to);
  const months = new Set();
  for (let d = new Date(from); d <= to; d = addDays(d, 1)) months.add(ymd(d).slice(0, 6));
  const rs = await Promise.all([...months].map(mo => get(`${API}${lg}/scoreboard?dates=${mo}&limit=500`, 6e4)));
  const end = addDays(to, 1);
  return rs.flatMap(d => d.events || []).map(x => ev(x, lg)).filter(m => m.date >= from && m.date < end);
}
async function weekAll() {
  const from = addDays(today0(), -2), to = addDays(today0(), 8);
  const rs = await Promise.allSettled(LEAGUES.map(l => rangeEvents(l.c, from, to)));
  const ok = rs.filter(r => r.status === 'fulfilled');
  if (!ok.length) throw new Error('تعذر الاتصال بمصدر البيانات');
  return ok.flatMap(r => r.value);
}
async function teamsOf(lg) {
  if (lg === EGY) return (await egyStandings())[0].rows.map(r => r.team);
  const d = await get(`${API}${lg}/teams`, 864e5);
  return (d.sports?.[0]?.leagues?.[0]?.teams || []).map(x => x.team);
}
async function resolveFav(f) {
  if (IDS[f.q]) return IDS[f.q];
  const ts = await teamsOf(f.lg);
  const t = ts.find(t => low(t.displayName) === f.q) || ts.find(t => low(t.displayName).includes(f.q) || low(t.name).includes(f.q) || low(t.shortDisplayName).includes(f.q));
  if (!t) return null;
  IDS[f.q] = { id: String(t.id), lg: f.lg, logo: tLogo(t) };
  save('ids', IDS);
  return IDS[f.q];
}
async function standings(lg) {
  if (lg === EGY) return egyStandings();
  const d = await get(`${API2}${lg}/standings`, 3e5);
  const out = [];
  const walk = n => { if (n?.standings?.entries?.length) out.push({ name: n.name || '', rows: n.standings.entries }); (n?.children || []).forEach(walk); };
  walk(d);
  return out;
}
const stat = (e, ...names) => { for (const n of names) { const s = (e.stats || []).find(x => x.name === n || x.type === n || x.abbreviation === n); if (s) return s.displayValue ?? s.value; } return ''; };
async function teamSchedule(lg, id) {
  if (isS(id)) return egyTeamSchedule(id);
  const [a, b] = await Promise.allSettled([get(`${API}${lg}/teams/${id}/schedule`, 3e5), get(`${API}${lg}/teams/${id}/schedule?fixture=true`, 3e5)]);
  const evs = [a, b].filter(r => r.status === 'fulfilled').flatMap(r => r.value.events || []).map(x => ev(x, x.league?.slug && LG[x.league.slug] ? x.league.slug : lg));
  const seen = new Set();
  return evs.filter(m => !seen.has(m.id) && seen.add(m.id)).sort((x, y) => x.date - y.date);
}
async function roster(lg, id) {
  if (isS(id)) return egyRoster(id);
  const d = await get(`${API}${lg}/teams/${id}/roster`, 36e5);
  let a = d.athletes || [];
  if (a[0]?.items) a = a.flatMap(g => g.items);
  return a;
}
async function news(lg, team) {
  if (lg === EGY) return [];
  const d = await get(`${API}${lg}/news?limit=30${team ? '&team=' + team : ''}`, 3e5);
  return (d.articles || []).map(n => ({ lg, h: n.headline, p: n.description, t: n.published ? new Date(n.published) : null, img: n.images?.[0]?.url, url: n.links?.web?.href }));
}

/* ================= الدوري المصري (TheSportsDB) =================
   ESPN لا يغطي الدوري المصري، فنستخدم TheSportsDB بالمفتاح التجريبي المجاني.
   حدود المفتاح المجاني: لا نتائج لحظية، و10 لاعبين فقط لكل نادٍ. */
const EGY = 'egy.1', TS = 'https://www.thesportsdb.com/api/v1/json/123/', TS_LG = 4829;
const isS = id => String(id).startsWith('s');
const sid = id => String(id).replace(/^s/, '');
function tsEv(x) {
  const st = String(x.strStatus || '').toUpperCase(), hs = x.intHomeScore, as = x.intAwayScore;
  const done = /FT|AET|PEN|AWARDED/.test(st) || (hs != null && hs !== '' && !/NS|POST|CANC|TBD/.test(st));
  const live = /1H|2H|HT|ET|LIVE|BT|^P$/.test(st) && !done;
  const t = x.strTimestamp ? x.strTimestamp.replace(/(\+00:00)?$/, '').slice(0, 19) + 'Z' : `${x.dateEvent}T${(x.strTime || '00:00:00').slice(0, 8)}Z`;
  const side = h => ({ en: x['str' + h + 'Team'], id: 's' + x['id' + h + 'Team'], raw: low(x['str' + h + 'Team']), name: AR[x['str' + h + 'Team']] || x['str' + h + 'Team'], logo: x['str' + h + 'TeamBadge'] ? x['str' + h + 'TeamBadge'] + '/tiny' : '', score: done || live ? (x['int' + h + 'Score'] ?? '') : '' });
  const home = side('Home'), away = side('Away');
  if (done) { home.win = +home.score > +away.score; away.win = +away.score > +home.score; }
  const lg = String(x.idLeague) === String(TS_LG) ? EGY : 'ts';
  return { id: 's' + x.idEvent, lg, lgName: x.strLeague, date: new Date(t), state: done ? 'post' : live ? 'in' : 'pre', detail: /POST|PPD/.test(st) ? 'postponed' : st, clock: '', home, away, venue: x.strVenue || '', tv: [], note: x.intRound ? 'الجولة ' + x.intRound : '', video: x.strVideo, raw: x };
}
async function egyInfo() {
  const [n, p] = await Promise.all([get(TS + 'eventsnextleague.php?id=' + TS_LG, 6e5).catch(() => ({})), get(TS + 'eventspastleague.php?id=' + TS_LG, 6e5).catch(() => ({}))]);
  const e = n.events?.[0] || p.events?.[0];
  if (!e) throw new Error('بيانات الدوري المصري غير متاحة');
  return { season: e.strSeason, cur: +(n.events?.[0]?.intRound || p.events?.[0]?.intRound || 1) };
}
async function egyRound(r, season) {
  const d = await get(`${TS}eventsround.php?id=${TS_LG}&r=${r}&s=${season}`, 6e5);
  return (d.events || []).map(tsEv);
}
async function egyRounds(rs) {
  const { season } = await egyInfo();
  const out = await Promise.all(rs.filter(r => r >= 1).map(r => egyRound(r, season).catch(() => [])));
  return out.flat();
}
async function egyRange(from, to) {
  const { cur } = await egyInfo();
  const end = addDays(to, 1);
  return (await egyRounds([cur - 2, cur - 1, cur, cur + 1, cur + 2])).filter(m => m.date >= from && m.date < end);
}
// نحسب الترتيب الكامل من نتائج كل الجولات (الجدول الجاهز في المفتاح المجاني يعرض 5 فرق فقط)
async function egyStandings() {
  const { cur } = await egyInfo();
  const ms = await egyRounds(Array.from({ length: cur + 1 }, (_, i) => i + 1));
  const T = {};
  const row = s => T[s.id] ||= { team: { id: s.id, displayName: s.en, name: s.en, logo: s.logo }, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0 };
  ms.forEach(m => {
    const h = row(m.home), a = row(m.away);
    if (m.state !== 'post' || m.home.score === '' || m.away.score === '') return;
    const x = +m.home.score, y = +m.away.score;
    h.p++; a.p++; h.f += x; h.a += y; a.f += y; a.a += x;
    if (x > y) { h.w++; a.l++; } else if (x < y) { a.w++; h.l++; } else { h.d++; a.d++; }
  });
  const rows = Object.values(T).map(r => ({ ...r, pts: r.w * 3 + r.d, gd: r.f - r.a }))
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.f - a.f || String(a.team.name).localeCompare(String(b.team.name)));
  const S = (name, v) => ({ name, displayValue: String(v) });
  return [{ name: '', calc: true, rows: rows.map((r, i) => ({ team: r.team, stats: [S('rank', i + 1), S('gamesPlayed', r.p), S('wins', r.w), S('ties', r.d), S('losses', r.l), S('pointsFor', r.f), S('pointsAgainst', r.a), S('pointDifferential', (r.gd > 0 ? '+' : '') + r.gd), S('points', r.pts)] })) }];
}
async function egyTeamSchedule(id) {
  const { cur } = await egyInfo();
  const [lgm, nx, ls] = await Promise.all([
    egyRounds(Array.from({ length: cur + 4 }, (_, i) => i + 1)),
    get(TS + 'eventsnext.php?id=' + sid(id), 6e5).catch(() => ({})),
    get(TS + 'eventslast.php?id=' + sid(id), 6e5).catch(() => ({})),
  ]);
  const extra = [...(nx.events || []), ...(ls.results || ls.events || [])].map(tsEv);
  const seen = new Set();
  return [...lgm.filter(m => m.home.id === id || m.away.id === id), ...extra].filter(m => !seen.has(m.id) && seen.add(m.id)).sort((a, b) => a.date - b.date);
}
async function egyRoster(id) {
  const d = await get(TS + 'lookup_all_players.php?id=' + sid(id), 864e5);
  const pk = p => /keeper/i.test(p) ? 'G' : /back|defen/i.test(p) ? 'D' : /midfield/i.test(p) ? 'M' : 'F';
  const age = b => { if (!b) return ''; const d = new Date(b), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
  return (d.player || []).map(p => ({ id: 's' + p.idPlayer, displayName: p.strPlayer, jersey: p.strNumber || '', position: { abbreviation: pk(p.strPosition || ''), displayName: p.strPosition }, age: age(p.dateBorn), dateOfBirth: p.dateBorn, citizenship: p.strNationality, headshot: (p.strCutout || p.strThumb) ? { href: (p.strCutout || p.strThumb) + '/small' } : null, displayHeight: p.strHeight, displayWeight: p.strWeight, partial: true }));
}
async function egyTeam(id) {
  const d = await get(TS + 'lookupteam.php?id=' + sid(id), 864e5);
  const t = d.teams?.[0] || {};
  return { team: { id, displayName: t.strTeam, name: t.strTeam, logos: [{ href: t.strBadge }], color: (t.strColour1 || '').replace('#', ''), venue: { fullName: t.strStadium }, location: t.strLocation, founded: t.intFormedYear } };
}

/* ================= اللاعبين ================= */
const PLAYERS = {}; // id -> {a, team, lg, tid}
const PS_LBL = { appearances: 'مباريات', starts: 'أساسي', subIns: 'بديلاً', totalGoals: 'أهداف', goalAssists: 'صناعة أهداف', totalShots: 'تسديدات', shotsOnTarget: 'على المرمى', yellowCards: 'إنذارات', redCards: 'طرد', foulsCommitted: 'أخطاء', foulsSuffered: 'أخطاء عليه', offsides: 'تسلل', saves: 'تصديات', goalsConceded: 'أهداف مستقبلة', shotsFaced: 'تسديدات واجهها', cleanSheet: 'شباك نظيفة' };
function pstats(a) {
  const o = {};
  const walk = x => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) return x.forEach(walk);
    if (x.name && x.displayValue != null && PS_LBL[x.name] && !(x.name in o)) o[x.name] = x.displayValue;
    for (const v of Object.values(x)) if (v && typeof v === 'object') walk(v);
  };
  walk(a.statistics);
  return o;
}
const POS = { G: 'حراس المرمى', D: 'المدافعون', M: 'لاعبو الوسط', F: 'المهاجمون' };
const posKey = a => { const s = (a.position?.abbreviation || a.position?.name || '?')[0].toUpperCase(); return POS[s] ? s : (/goal/i.test(a.position?.name) ? 'G' : /def/i.test(a.position?.name) ? 'D' : /mid/i.test(a.position?.name) ? 'M' : 'F'); };
const POS_AR = { G: 'حارس مرمى', D: 'مدافع', M: 'لاعب وسط', F: 'مهاجم' };
const initials = n => String(n || '?').split(' ').map(w => w[0]).slice(0, 2).join('');
const favP = a => FAV.players.some(p => low(a.displayName || a.fullName).includes(p.q));
function pCard(a, team, lg, tid) {
  PLAYERS[a.id] = { a, team, lg, tid };
  const s = pstats(a), k = posKey(a);
  const line = [POS_AR[k], a.age ? a.age + ' سنة' : '', a.citizenship || ''].filter(Boolean).join(' · ');
  const g = s.totalGoals && s.totalGoals !== '0' ? ` · ${esc(s.totalGoals)} هدف` : '';
  return `<button class="p${favP(a) ? ' fv' : ''}" data-p="${esc(a.id)}"><span class="ph">${a.headshot?.href ? img(a.headshot.href) : esc(a.jersey || initials(a.displayName))}</span><span><b>${esc(a.displayName)}</b><small>${a.jersey ? '#' + esc(a.jersey) + ' · ' : ''}${esc(line)}${g}</small></span></button>`;
}
function playerSheet(id) {
  const P = PLAYERS[id]; if (!P) return;
  const { a, team } = P, s = pstats(a), on = favP(a);
  const info = [['المركز', a.position?.displayName || POS_AR[posKey(a)]], ['الرقم', a.jersey], ['العمر', a.age], ['الجنسية', a.citizenship], ['تاريخ الميلاد', a.dateOfBirth ? new Date(a.dateOfBirth).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : ''], ['الطول', a.displayHeight], ['الوزن', a.displayWeight], ['القدم', a.hand?.displayValue || a.foot]].filter(x => x[1]);
  const st = Object.keys(PS_LBL).filter(k => s[k] != null);
  openModal(`<div class="pc"><span class="p" style="border:0;background:none;padding:0;width:auto"><span class="ph">${a.headshot?.href ? img(a.headshot.href) : esc(a.jersey || initials(a.displayName))}</span></span>
    <div><h2 style="margin:0">${esc(a.displayName)}</h2><div class="sub">${esc(a.fullName && a.fullName !== a.displayName ? a.fullName + ' · ' : '')}${esc(team)}</div>
    <button class="btn ${on ? 'o' : ''}" style="margin-top:10px" id="pfav">${on ? 'إزالة من لاعبيني' : 'أضِف إلى لاعبيني'}</button></div></div>
    <div class="kv">${info.map(([k, v]) => `<div><small>${k}</small><b style="font-size:16px">${esc(v)}</b></div>`).join('')}</div>
    ${st.length ? `<h3 style="margin-top:18px">إحصائيات الموسم</h3><div class="kv">${st.map(k => `<div><small>${PS_LBL[k]}</small><b>${esc(s[k])}</b></div>`).join('')}</div>` : '<p class="note">لا توجد إحصائيات منشورة لهذا اللاعب بعد.</p>'}
    <div class="links"><a class="btn g" href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.displayName + ' highlights')}" target="_blank" rel="noopener">أهدافه ولقطاته على يوتيوب</a></div>`);
  $('#pfav').onclick = () => {
    const nm = low(a.displayName);
    if (on) FAV.players = FAV.players.filter(p => !nm.includes(p.q));
    else FAV.players.push({ lg: P.lg, tid: P.tid, q: nm, ar: a.displayName });
    save('fav2', FAV); closeModal(); route(true);
  };
}

// يبحث عن اللاعب في ناديه المسجّل، ولو انتقل يبحث في باقي الدوريات ويحدّث مكانه
const hasP = (a, q) => low(a.displayName).includes(q) || low(a.fullName).includes(q);
async function findPlayer(p) {
  let tid = p.tid;
  if (!tid && p.team) tid = (await resolveFav({ lg: p.lg, q: p.team }).catch(() => null))?.id;
  if (tid) { const a = (await roster(p.lg, tid).catch(() => [])).find(a => hasP(a, p.q)); if (a) return { a, lg: p.lg, tid, team: await teamLabel(p.lg, tid) }; }
  for (const lg of ['tur.1', 'ksa.1', 'eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1']) {
    for (const t of await teamsOf(lg).catch(() => [])) {
      const a = (await roster(lg, t.id).catch(() => [])).find(a => hasP(a, p.q));
      if (a) { Object.assign(p, { lg, tid: String(t.id), team: low(t.displayName) }); save('fav2', FAV); return { a, lg, tid: String(t.id), team: tName(t) }; }
    }
  }
  return null;
}
async function teamLabel(lg, tid) { const t = (await teamsOf(lg).catch(() => [])).find(t => String(t.id) === String(tid)); return t ? tName(t) : ''; }

/* ================= واجهة عامة ================= */
function openModal(h) { $('#mbody').innerHTML = h; $('#modal').hidden = false; }
function closeModal() { $('#modal').hidden = true; }
$('#mx').onclick = closeModal;
$('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) playerSheet(b.dataset.p); });

const errBox = e => `<p class="err">تعذّر تحميل البيانات (${esc(e.message || e)}). تأكد من اتصال الإنترنت ثم <a href="javascript:location.reload()" style="text-decoration:underline">أعد المحاولة</a>.</p>`;
const subTabs = (base, tabs, cur) => `<nav class="st scroll">${tabs.map(([k, n]) => `<a href="${base}/${k}" class="${k === cur ? 'on' : ''}">${n}</a>`).join('')}</nav>`;

function groupByLeague(list) {
  const g = {};
  list.forEach(m => (g[m.lg] ||= []).push(m));
  return LEAGUES.filter(l => g[l.c]).map(l => [l, g[l.c].sort((a, b) => a.date - b.date)]);
}
const lgBlock = ([l, ms]) => `<section class="lg"><div class="lgh"><a href="#/league/${l.c}/matches">${esc(l.n)}</a><small>${esc(l.s)}</small></div>${ms.map(m => card(m)).join('')}</section>`;

/* ================= الصفحات ================= */
async function vToday(off = 0, silent) {
  off = Math.max(-2, Math.min(7, +off || 0));
  const day = addDays(today0(), off), key = ymd(day);
  if (!silent) app.innerHTML = `<div class="hero"><h1>${dayName(off) ? 'مباريات ' + dayName(off) : 'مباريات ' + fDay(day)}</h1><p>${fDay(day)}</p></div><p class="load">جاري جلب المباريات من كل الدوريات…</p>`;
  Promise.all(FAV.teams.map(f => resolveFav(f).catch(() => null)));
  const all = await weekAll();
  const list = all.filter(m => ymd(m.date) === key);
  const live = list.filter(m => m.state === 'in');
  const favs = list.filter(isFavM);
  const strip = [-1, 0, 1, 2, 3, 4, 5, 6].map(o => { const d = addDays(today0(), o); const n = all.filter(m => ymd(m.date) === ymd(d)).length; return `<a class="chip${o === off ? ' on' : ''}" href="#/today/${o}">${dayName(o) || wd(d)}<small>${fShort(d)} · ${n} مباراة</small></a>`; }).join('');
  app.innerHTML = `<div class="hero"><h1>${dayName(off) ? 'مباريات ' + dayName(off) : 'مباريات ' + fDay(day)}</h1>
   <p>${fDay(day)} · ${list.length} مباراة${live.length ? ` · <b>${live.length} مباشر الآن</b>` : ''}</p>
   <div class="chips scroll">${strip}</div></div>
   ${favs.length ? `<h2>مباريات فِرَقك</h2>${favs.sort((a, b) => a.date - b.date).map(m => card(m, 1)).join('')}` : ''}
   ${live.length && off === 0 ? `<h2><span class="live" style="font-size:inherit">مباشر الآن</span></h2>${live.map(m => card(m, 1)).join('')}` : ''}
   ${list.length ? `<h2>كل المباريات</h2>${groupByLeague(list).map(lgBlock).join('')}` : `<p class="empty">لا توجد مباريات في الدوريات المتابَعة في هذا اليوم.</p>`}`;
}

async function vWeek(filter = 'main', silent) {
  if (!silent) app.innerHTML = `<div class="hero"><h1>جدول الأسبوع</h1><p>من اليوم حتى ${fDay(addDays(today0(), 6))}</p></div><p class="load">جاري التحميل…</p>`;
  Promise.all(FAV.teams.map(f => resolveFav(f).catch(() => null)));
  const all = await weekAll();
  const f = { fav: isFavM, main: m => MAIN.includes(m.lg) || isFavM(m), all: () => true }[filter] || (() => true);
  const days = [0, 1, 2, 3, 4, 5, 6].map(o => addDays(today0(), o));
  const chips = [['fav', 'فِرَقي فقط'], ['main', 'الدوريات الكبرى'], ['all', 'كل البطولات']].map(([k, n]) => `<a class="chip${k === filter ? ' on' : ''}" href="#/week/${k}">${n}</a>`).join('');
  app.innerHTML = `<div class="hero"><h1>جدول الأسبوع</h1><p>من ${fDay(days[0])} إلى ${fDay(days[6])}</p><div class="chips scroll">${chips}</div></div>` +
    days.map((d, i) => {
      const ms = all.filter(m => ymd(m.date) === ymd(d) && f(m));
      return `<h2>${dayName(i) ? dayName(i) + ' — ' : ''}${fDay(d)} <span class="sub">(${ms.length})</span></h2>` + (ms.length ? groupByLeague(ms).map(lgBlock).join('') : '<p class="note">لا مباريات.</p>');
    }).join('');
}

async function vFav() {
  app.innerHTML = `<div class="hero"><h1>فِرَقي ولاعبيني</h1><p>كل ما يخص الأندية واللاعبين اللي بتتابعهم في مكان واحد.</p></div><p class="load">جاري التحميل…</p>`;
  const teams = await Promise.all(FAV.teams.map(async f => {
    try {
      const r = await resolveFav(f); if (!r) return { f, miss: 1 };
      const sch = await teamSchedule(f.lg, r.id).catch(() => []);
      const now = Date.now();
      const next = sch.filter(m => m.state !== 'post' && m.date >= now - 3 * 36e5).slice(0, 2);
      const last = sch.filter(m => m.state === 'post').slice(-2).reverse();
      let pos = '';
      try { const gs = await standings(f.lg); for (const g of gs) g.rows.forEach((e, i) => { if (String(e.team?.id) === r.id) pos = `المركز ${stat(e, 'rank') || i + 1} · ${stat(e, 'points')} نقطة`; }); } catch { }
      return { f, r, next, last, pos };
    } catch (e) { return { f, miss: 1 }; }
  }));
  const pls = await Promise.all(FAV.players.map(async p => {
    try {
      const hit = await findPlayer(p);
      return hit ? pCard(hit.a, hit.team, hit.lg, hit.tid) : `<div class="tile"><b>${esc(p.ar)}</b><span class="note">لم يُعثر عليه في قوائم الأندية المتاحة.</span></div>`;
    } catch { return null; }
  }));
  const ucl = await rangeEvents('uefa.champions', addDays(today0(), -3), addDays(today0(), 30)).catch(() => []);
  app.innerHTML = `<div class="hero"><h1>فِرَقي ولاعبيني</h1><p>كل ما يخص الأندية واللاعبين اللي بتتابعهم في مكان واحد.</p></div>
  <h2>أنديتي</h2><div class="grid">${teams.map(t => t.miss ? `<div class="tile"><b>${esc(t.f.ar)}</b><span class="note">لم يُعثر على الفريق في بيانات ${esc(LG[t.f.lg]?.n || t.f.lg)}.</span></div>` : `
    <div class="ft" style="--c:${esc(t.f.c || '#0b5a34')}"><a class="hd" href="#/team/${t.f.lg}/${t.r.id}">${img(t.r.logo)}<div><h3>${esc(t.f.ar)}</h3><small>${esc(LG[t.f.lg]?.n || '')}${t.pos ? ' · ' + esc(t.pos) : ''}</small></div></a>
    <div class="bd"><div class="lbl">القادم</div>${t.next.length ? t.next.map(m => card(m, 1)).join('') : '<p class="note" style="padding:0 8px">لا مباريات معلنة.</p>'}
    <div class="lbl">آخر النتائج</div>${t.last.length ? t.last.map(m => card(m, 1)).join('') : '<p class="note" style="padding:0 8px">—</p>'}</div></div>`).join('')}</div>
  <h2>لاعبيني</h2><div class="pl">${pls.filter(Boolean).join('') || '<p class="note">اضغط على أي لاعب في صفحة ناديه ثم «أضِف إلى لاعبيني».</p>'}</div>
  <h2>دوري أبطال أوروبا</h2>${ucl.length ? ucl.slice(0, 12).map(m => card(m)).join('') : '<p class="note">لا مباريات خلال الشهر القادم — <a href="#/league/uefa.champions/table" style="text-decoration:underline">شوف الترتيب</a>.</p>'}
  <h2>إدارة الاهتمامات</h2><div class="box"><p class="note" style="margin-top:0">افتح صفحة أي نادٍ واضغط «تابِع» لإضافته، أو أزله من هنا.</p>
   <div class="links">${FAV.teams.map((t, i) => `<button class="btn o" data-rm="${i}">إزالة ${esc(t.ar)}</button>`).join('')}<button class="btn o" id="reset">استعادة الاختيارات الأصلية</button></div></div>`;
  app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { FAV.teams.splice(+b.dataset.rm, 1); save('fav2', FAV); vFav(); });
  $('#reset').onclick = () => { FAV = structuredClone(DEF_FAV); save('fav2', FAV); vFav(); };
}

function vLeagues() {
  const tile = l => `<a class="tile k${l.k === 'fav' ? ' r' : ''}" href="#/league/${l.c}/matches"><span class="big">${esc(l.n)}</span><span class="flag">${esc(l.s)}</span></a>`;
  app.innerHTML = `<div class="hero"><h1>الدوريات والبطولات</h1><p>كل دوري فيه: المباريات، الترتيب، الهدافين، الأخبار، والأندية بلاعبيها.</p></div>
   <h2>الدوريات الخمس الكبرى</h2><div class="grid">${LEAGUES.filter(l => l.k === 'big').map(tile).join('')}</div>
   <h2>دورياتك المفضّلة</h2><div class="grid">${LEAGUES.filter(l => l.k === 'fav').map(tile).join('')}</div>
   <h2>البطولات القارية والكؤوس</h2><div class="grid">${LEAGUES.filter(l => l.k === 'cup').map(tile).join('')}</div>`;
}

async function vLeague(lg, tab = 'matches', silent) {
  const L = LG[lg] || { n: lg, s: '' };
  const tabs = [['matches', 'المباريات'], ['table', 'الترتيب'], ['scorers', 'الهدافون'], ['news', 'الأخبار'], ['teams', 'الأندية']];
  const head = `<div class="hero"><h1>${esc(L.n)}</h1><p>${esc(L.s)}${lg === EGY ? ' · النتائج تُحدَّث بعد نهاية كل مباراة' : ''}</p></div>${subTabs('#/league/' + lg, tabs.filter(t => lg !== EGY || t[0] !== 'news'), tab)}`;
  if (!silent) app.innerHTML = head + '<p class="load">جاري التحميل…</p>';
  let body = '';
  if (tab === 'matches') {
    const ms = await rangeEvents(lg, addDays(today0(), -10), addDays(today0(), 21));
    const days = {};
    ms.sort((a, b) => a.date - b.date).forEach(m => (days[ymd(m.date)] ||= []).push(m));
    const keys = Object.keys(days);
    body = keys.length ? keys.map(k => `<h2 id="d${k}">${fDay(days[k][0].date)}</h2>${days[k].map(m => card(m)).join('')}`).join('') : '<p class="empty">لا مباريات خلال الفترة القريبة.</p>';
    app.innerHTML = head + body;
    const first = keys.find(k => k >= ymd(today0()));
    if (first && !silent) document.getElementById('d' + first)?.scrollIntoView({ block: 'start' });
    return;
  }
  if (tab === 'table') {
    const gs = await standings(lg);
    const notes = new Map();
    const fid = favTeamIds();
    body = gs.length ? gs.map(g => `${gs.length > 1 ? `<h2>${esc(g.name)}</h2>` : '<div style="height:12px"></div>'}<div class="scroll"><table><thead><tr><th>#</th><th style="text-align:start">النادي</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th class="hide-s">له:عليه</th><th>±</th><th>نقاط</th></tr></thead><tbody>${g.rows.map((e, i) => {
      const t = e.team || {}, col = e.note?.color ? '#' + String(e.note.color).replace('#', '') : '';
      if (col && e.note?.description) notes.set(e.note.description, col);
      return `<tr class="${fid.includes(String(t.id)) || isFavTeam(t.id, low(t.displayName)) ? 'me' : ''}"><td class="rk" style="${col ? 'border-color:' + esc(col) : ''}">${esc(stat(e, 'rank') || i + 1)}</td><td class="tn"><a href="#/team/${lg}/${esc(t.id)}">${img(tLogo(t))}${esc(tName(t))}</a></td><td>${esc(stat(e, 'gamesPlayed'))}</td><td>${esc(stat(e, 'wins'))}</td><td>${esc(stat(e, 'ties'))}</td><td>${esc(stat(e, 'losses'))}</td><td class="hide-s" dir="ltr">${esc(stat(e, 'pointsFor'))}:${esc(stat(e, 'pointsAgainst'))}</td><td dir="ltr">${esc(stat(e, 'pointDifferential'))}</td><td class="pts">${esc(stat(e, 'points'))}</td></tr>`;
    }).join('')}</tbody></table></div>`).join('') + `<div class="notes">${[...notes].map(([d, c]) => `<span style="--c:${esc(c)}" class="en">${esc(d)}</span>`).join('')}</div>` : '<p class="empty">الترتيب غير متاح لهذه البطولة (بطولة خروج مغلوب أو لم تبدأ).</p>';
    if (lg === EGY && gs.length) body += '<p class="note">الترتيب محسوب تلقائياً من نتائج كل الجولات، وقد يختلف مؤقتاً عن الرسمي في حالة المباريات المؤجلة أو خصم النقاط.</p>';
  }
  if (tab === 'scorers') {
    let cats = [];
    if (lg !== EGY) try { const d = await get(`${API}${lg}/statistics`, 6e5); cats = (d.stats || d.statistics || []).filter(c => c.leaders?.length); } catch { }
    const lbl = c => /assist/i.test(c.name) ? 'أكثر صناعة للأهداف' : /goal|scor/i.test(c.name) ? 'الهدافون' : c.displayName || c.name;
    body = cats.length ? `<div class="two">${cats.slice(0, 2).map(c => {
      const max = Math.max(...c.leaders.map(x => +x.value || 0), 1);
      return `<div><h2>${esc(lbl(c))}</h2><div class="bars">${c.leaders.slice(0, 15).map((x, i) => { const a = x.athlete || {}; return `<div class="br"><span class="n">${i + 1}</span><span class="who">${img(a.headshot?.href || a.headshot)}<span>${esc(a.displayName)}<small>${esc(tName(a.team) !== '—' ? tName(a.team) : '')}</small></span></span><span class="v">${esc(x.value != null ? Math.round(+x.value) : x.displayValue)}</span><span class="track"><i style="width:${(+x.value || 0) / max * 100}%"></i></span></div>`; }).join('')}</div></div>`;
    }).join('')}</div>` : '<p class="empty">قائمة الهدافين غير متاحة لهذه البطولة حالياً.</p>';
  }
  if (tab === 'news') body = newsGrid(await news(lg));
  if (tab === 'teams') {
    const ts = await teamsOf(lg);
    body = `<div class="grid" style="margin-top:16px">${ts.sort((a, b) => tName(a).localeCompare(tName(b), 'ar')).map(t => `<a class="tile" href="#/team/${lg}/${esc(t.id)}"><span class="row">${img(tLogo(t), 'logo')}<b>${esc(tName(t))}</b></span></a>`).join('')}</div>`;
  }
  app.innerHTML = head + body;
}

const newsGrid = list => list.length ? `<div class="news" style="margin-top:16px">${list.map(n => `<a class="nw" href="${esc(n.url || '#')}" target="_blank" rel="noopener">${n.img ? img(n.img) : ''}<div class="en"><small>${esc(LG[n.lg]?.n || '')}${n.t ? ' · ' + fShort(n.t) : ''}</small><h3>${esc(n.h)}</h3>${n.p ? `<p>${esc(n.p)}</p>` : ''}</div></a>`).join('')}</div><p class="note">الأخبار من ESPN بالإنجليزية — اضغط على الخبر لقراءته كاملاً (يمكنك ترجمة الصفحة من المتصفح).</p>` : '<p class="empty">لا أخبار حالياً.</p>';

async function vTeam(lg, id, tab = 'overview') {
  const head0 = `<div class="hero"><p class="load" style="color:#fff">جاري تحميل النادي…</p></div>`;
  app.innerHTML = head0;
  const d = isS(id) ? await egyTeam(id) : await get(`${API}${lg}/teams/${id}`, 6e5);
  const t = d.team || {};
  const raw = low(t.displayName);
  const fi = FAV.teams.findIndex(f => IDS[f.q]?.id === String(id) || raw.includes(f.q));
  const color = t.color ? '#' + t.color : 'var(--pitch)';
  const tabs = [['overview', 'نظرة عامة'], ['squad', 'اللاعبون'], ['matches', 'كل المباريات'], ['news', 'الأخبار']].filter(x => !isS(id) || x[0] !== 'news');
  const head = `<div class="hero" style="background:${esc(color)}"><div class="th">${img(tLogo(t))}<div style="flex:1"><h1>${esc(tName(t))}</h1><p>${esc(t.displayName !== tName(t) ? t.displayName + ' · ' : '')}${esc(LG[lg]?.n || '')}${t.standingSummary ? ' · ' + esc(t.standingSummary) : ''}</p></div>
    <button class="star${fi >= 0 ? ' on' : ''}" id="tfav">${fi >= 0 ? 'تتابعه ✓' : 'تابِع النادي'}</button></div></div>${subTabs('#/team/' + lg + '/' + id, tabs, tab)}`;
  app.innerHTML = head + '<p class="load">جاري التحميل…</p>';
  let body = '';
  if (tab === 'overview' || tab === 'matches') {
    const sch = await teamSchedule(lg, id).catch(() => []);
    const now = Date.now();
    const next = sch.filter(m => m.state !== 'post' && m.date >= now - 3 * 36e5), last = sch.filter(m => m.state === 'post').reverse();
    if (tab === 'matches') body = `<h2>القادمة</h2>${next.map(m => card(m, 1)).join('') || '<p class="note">لا يوجد.</p>'}<h2>السابقة</h2>${last.map(m => card(m, 1)).join('') || '<p class="note">لا يوجد.</p>'}`;
    else {
      const form = last.slice(0, 5).map(m => { const home = String(m.home.id) === String(id); const me = +(home ? m.home.score : m.away.score), op = +(home ? m.away.score : m.home.score); return me > op ? ['ف', 'var(--pitch2)'] : me < op ? ['خ', 'var(--red)'] : ['ت', 'var(--mute)']; });
      const rec = t.record?.items?.[0];
      const kv = [['الترتيب', t.standingSummary], ['السجل', rec?.summary], ['التأسيس', t.founded], ['الملعب', t.venue?.fullName || d.team?.franchise?.venue?.fullName], ['المدينة', t.location]].filter(x => x[1]);
      body = `${kv.length ? `<div class="kv">${kv.map(([k, v]) => `<div><small>${k}</small><b style="font-size:16px">${esc(v)}</b></div>`).join('')}</div>` : ''}
       ${form.length ? `<h2>آخر ${form.length} مباريات</h2><div class="links">${form.map(([l, c]) => `<span style="background:${c};color:#fff;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:800 18px Cairo">${l}</span>`).join('')}</div>` : ''}
       <div class="two"><div><h2>المباريات القادمة</h2>${next.slice(0, 5).map(m => card(m, 1)).join('') || '<p class="note">لا مباريات معلنة.</p>'}</div>
       <div><h2>آخر النتائج</h2>${last.slice(0, 5).map(m => card(m, 1)).join('') || '<p class="note">—</p>'}</div></div>
       <p><a class="btn g" href="#/team/${lg}/${id}/squad">بروفايلات اللاعبين</a></p>`;
    }
  }
  if (tab === 'squad') {
    const ros = await roster(lg, id);
    const g = {};
    ros.forEach(a => (g[posKey(a)] ||= []).push(a));
    body = ros.length ? ['G', 'D', 'M', 'F'].filter(k => g[k]).map(k => `<h2>${POS[k]} <span class="sub">(${g[k].length})</span></h2><div class="pl">${g[k].sort((a, b) => (+a.jersey || 99) - (+b.jersey || 99)).map(a => pCard(a, tName(t), lg, id)).join('')}</div>`).join('') + (ros[0]?.partial ? '<p class="note">مصدر بيانات الدوري المصري المجاني يعرض جزءاً من القائمة فقط (حتى 10 لاعبين).</p>' : '<p class="note">اضغط على أي لاعب لعرض بروفايله الكامل وإحصائياته.</p>') : '<p class="empty">قائمة اللاعبين غير متاحة.</p>';
  }
  if (tab === 'news') {
    let n = await news(lg, id).catch(() => []);
    if (!n.length) n = (await news(lg)).filter(x => low(x.h + x.p).includes(low(t.shortDisplayName || t.displayName)));
    body = newsGrid(n);
  }
  app.innerHTML = head + body;
  $('#tfav').onclick = () => {
    if (fi >= 0) FAV.teams.splice(fi, 1);
    else { const q = raw; IDS[q] = { id: String(id), lg, logo: tLogo(t) }; save('ids', IDS); FAV.teams.push({ lg, q, ar: tName(t), c: color.startsWith('#') ? color : '' }); }
    save('fav2', FAV); vTeam(lg, id, tab);
  };
}

const MS_LBL = { possessionPct: 'الاستحواذ %', totalShots: 'التسديدات', shotsOnTarget: 'على المرمى', wonCorners: 'الركنيات', foulsCommitted: 'الأخطاء', offsides: 'التسلل', yellowCards: 'الإنذارات', redCards: 'الطرد', saves: 'التصديات', accuratePasses: 'تمريرات صحيحة', totalPasses: 'التمريرات', totalCrosses: 'العرضيات', effectiveTackles: 'افتكاك ناجح' };
async function vMatchS(id) {
  const d = await get(TS + 'lookupevent.php?id=' + sid(id), 6e4);
  const x = d.events?.[0]; if (!x) throw new Error('المباراة غير موجودة');
  const m = tsEv(x), h = m.home, a = m.away, lg = m.lg === EGY ? EGY : '';
  const info = [['البطولة', x.strLeague], ['الجولة', x.intRound], ['الملعب', x.strVenue], ['المدينة', x.strCity], ['الحكم', x.strOfficial], ['الحضور', x.intSpectators], ['الموعد', fDay(m.date) + ' · ' + fTime(m.date)]].filter(v => v[1]);
  const tl = (t, s) => lg ? `<a href="#/team/${lg}/${esc(s.id)}">${t}</a>` : `<div>${t}</div>`;
  app.innerHTML = `<div class="hero"><p style="text-align:center;margin-bottom:12px">${esc(x.strLeague || '')}${m.note ? ' · ' + esc(m.note) : ''}</p>
   <div class="score">${tl(img(h.logo.replace('/tiny', '')) + `<span class="sn">${esc(h.name)}</span>`, h)}
   <div>${m.state === 'pre' ? `<div class="big" style="font-size:34px">${fTime(m.date)}</div><small>${fDay(m.date)}</small>` : `<div class="big sc"><span>${esc(h.score)}</span>-<span>${esc(a.score)}</span></div><small>${m.state === 'in' ? 'جارية' : 'انتهت'}</small>`}</div>
   ${tl(img(a.logo.replace('/tiny', '')) + `<span class="sn">${esc(a.name)}</span>`, a)}</div></div>
   <p class="note">تفاصيل الأحداث والتشكيل والإحصائيات غير متاحة مجاناً لهذه البطولة؛ النتيجة تتحدث بعد نهاية المباراة.</p>
   <h2>أين تشاهد المباراة</h2><div class="box">${watchFor(lg || 'ts', [], h.name + ' ' + a.name)}${/^https?:/.test(x.strVideo || '') ? `<div class="links"><a class="btn g" href="${esc(x.strVideo)}" target="_blank" rel="noopener">فيديو الملخص</a></div>` : ''}</div>
   <h2>معلومات</h2><div class="kv">${info.map(([k, v]) => `<div><small>${k}</small><b style="font-size:15px">${esc(v)}</b></div>`).join('')}</div>`;
}
async function vMatch(lg, id, silent) {
  if (!silent) app.innerHTML = '<p class="load">جاري تحميل المباراة…</p>';
  if (isS(id)) return vMatchS(id);
  const d = await get(`${API}${lg}/summary?event=${id}`, 30000);
  const c = d.header?.competitions?.[0] || {};
  const m = ev({ id, date: c.date, status: c.status, competitions: [c] }, lg);
  const comp = c.competitors || [];
  const hid = comp.find(x => x.homeAway === 'home')?.team?.id;
  // الأحداث
  const kes = (d.keyEvents || []).filter(k => /goal|card|sub|penalty|own/i.test(k.type?.type || k.type?.text || ''));
  const icon = k => { const s = low(k.type?.type || k.type?.text); return /red/.test(s) ? 'r' : /yellow/.test(s) ? 'y' : /sub/.test(s) ? 's' : 'g'; };
  const who = k => (k.participants || []).map(p => p.athlete?.displayName).filter(Boolean).join(' ← ') || k.shortText || k.text || '';
  const evH = kes.length ? kes.map(k => { const home = String(k.team?.id) === String(hid); const txt = `<span class="ic ${icon(k)}"></span>${esc(who(k))}`; return `<div class="ev"><span>${home ? txt : ''}</span><span class="c">${esc(k.clock?.displayValue || '')}</span><span class="a">${home ? '' : txt}</span></div>`; }).join('') : '<p class="note">لا أحداث بعد.</p>';
  // الإحصائيات
  const bt = d.boxscore?.teams || [];
  const sv = (t, n) => (t?.statistics || []).find(s => s.name === n)?.displayValue;
  const hT = bt.find(t => String(t.team?.id) === String(hid)) || bt[0], aT = bt.find(t => t !== hT);
  const stH = hT && aT ? Object.keys(MS_LBL).filter(n => sv(hT, n) != null).map(n => { const a = parseFloat(sv(hT, n)) || 0, b = parseFloat(sv(aT, n)) || 0, s = a + b || 1; return `<div class="sb"><div class="l"><span>${esc(sv(hT, n))}</span><span>${MS_LBL[n]}</span><span>${esc(sv(aT, n))}</span></div><div class="b"><i style="width:${a / s * 100}%"></i><i style="width:${b / s * 100}%"></i></div></div>`; }).join('') : '';
  // التشكيلات
  const ros = d.rosters || [];
  const luH = ros.length ? `<div class="two lu">${ros.map(r => { const pl = r.roster || []; const li = x => `<li><span class="j">${esc(x.jersey || '')}</span><span>${esc(x.athlete?.displayName || '')}${x.position?.abbreviation ? ` <span class="sub">${esc(x.position.abbreviation)}</span>` : ''}${x.subbedIn ? ' <span class="ic s"></span>' : ''}</span></li>`; return `<div class="box"><h3>${esc(tName(r.team))}${r.formation ? ` <span class="sub">(${esc(r.formation)})</span>` : ''}</h3><ul>${pl.filter(x => x.starter).map(li).join('')}</ul>${pl.some(x => !x.starter) ? `<div class="lbl note" style="margin-top:8px">البدلاء</div><ul>${pl.filter(x => !x.starter).map(li).join('')}</ul>` : ''}</div>`; }).join('')}</div>` : '<p class="note">التشكيل يُعلن قبل المباراة بساعة تقريباً.</p>';
  const gi = d.gameInfo || {};
  const info = [['الملعب', gi.venue?.fullName], ['المدينة', gi.venue?.address?.city], ['الحضور', gi.attendance ? Number(gi.attendance).toLocaleString('ar-EG') : ''], ['الحكم', (gi.officials || [])[0]?.displayName], ['البطولة', LG[lg]?.n], ['الموعد', m.date && !isNaN(m.date) ? fDay(m.date) + ' · ' + fTime(m.date) : '']].filter(x => x[1]);
  const tv = [...new Set([...(c.broadcasts || []).flatMap(b => [b.media?.shortName, ...(b.names || [])]), ...(d.broadcasts || []).map(b => b.media?.shortName)].filter(Boolean))];
  const h = m.home, a = m.away;
  app.innerHTML = `<div class="hero"><p style="text-align:center;margin-bottom:12px"><a href="#/league/${lg}/matches">${esc(LG[lg]?.n || '')}</a>${m.note ? ' · ' + esc(m.note) : ''}</p>
   <div class="score"><a href="#/team/${lg}/${esc(h.id)}">${img(h.logo)}<span class="sn">${esc(h.name)}</span></a>
   <div>${m.state === 'pre' ? `<div class="big" style="font-size:34px">${fTime(m.date)}</div><small>${fDay(m.date)}</small>` : `<div class="big sc"><span>${esc(h.score)}</span>-<span>${esc(a.score)}</span></div>${m.state === 'in' ? `<span class="live" style="color:#fff">${esc(liveLbl(m))}</span>` : '<small>انتهت</small>'}`}</div>
   <a href="#/team/${lg}/${esc(a.id)}">${img(a.logo)}<span class="sn">${esc(a.name)}</span></a></div></div>
   ${m.state !== 'pre' ? `<h2>أحداث المباراة</h2><div class="box">${evH}</div>` : ''}
   ${stH ? `<h2>الإحصائيات</h2><div class="box">${stH}</div>` : ''}
   <h2>التشكيل</h2>${luH}
   <h2>أين تشاهد المباراة</h2><div class="box">${watchFor(lg, tv, h.name + ' ' + a.name)}</div>
   ${info.length ? `<h2>معلومات</h2><div class="kv">${info.map(([k, v]) => `<div><small>${k}</small><b style="font-size:15px">${esc(v)}</b></div>`).join('')}</div>` : ''}`;
}

/* ================= أين أشاهد ================= */
// منصات رسمية (الحقوق تختلف حسب الدولة والموسم — راجع المنصة قبل المباراة)
const WATCH = {
  'uefa.champions': ['beIN SPORTS'], 'eng.1': ['beIN SPORTS'], 'fra.1': ['beIN SPORTS'],
  'ksa.1': ['ثمانية (Thmanyah)'], 'egy.1': ['أون تايم سبورت (ON Time Sports)'],
};
const PLATFORMS = [
  ['beIN SPORTS CONNECT', 'https://connect.bein.com', 'دوري الأبطال، الإنجليزي، الفرنسي وبطولات كثيرة في الشرق الأوسط وشمال أفريقيا (اشتراك)'],
  ['TOD', 'https://www.tod.tv', 'منصة beIN للبث عبر الإنترنت (اشتراك)'],
  ['ثمانية', 'https://thmanyah.com', 'دوري روشن السعودي'],
  ['Shahid', 'https://shahid.mbc.net', 'بطولات ومحتوى رياضي على MBC (مجاني جزئياً واشتراك)'],
  ['Watch iT', 'https://www.watchit.com', 'منصة الشركة المتحدة في مصر'],
  ['يوتيوب — ملخصات رسمية', 'https://www.youtube.com/results?search_query=%D9%85%D9%84%D8%AE%D8%B5+%D9%85%D8%A8%D8%A7%D8%B1%D8%A7%D8%A9', 'ملخصات وأهداف مجانية تنشرها القنوات والأندية الرسمية'],
];
function watchFor(lg, tv, q) {
  const reg = WATCH[lg] || [];
  return `${reg.length ? `<p style="margin-top:0"><b>في الشرق الأوسط عادةً على:</b> ${reg.map(esc).join('، ')}</p>` : ''}
   ${tv.length ? `<p><b>قنوات مذكورة في بيانات المباراة:</b> <span class="en" style="display:inline">${tv.map(esc).join(', ')}</span></p>` : ''}
   <div class="links"><a class="btn" href="https://www.youtube.com/results?search_query=${encodeURIComponent('ملخص ' + q)}" target="_blank" rel="noopener">الملخص والأهداف على يوتيوب</a><a class="btn o" href="#/watch">كل المنصات الرسمية</a></div>
   <p class="note">حقوق البث تختلف من دولة لأخرى وتتغير كل موسم، فتأكد من المنصة قبل المباراة.</p>`;
}
function vWatch() {
  app.innerHTML = `<div class="hero"><h1>أين أشاهد المباريات</h1><p>البث المباشر القانوني للمباريات الكبرى غالباً باشتراك؛ المجاني والقانوني هو الملخصات الرسمية وبعض القنوات المفتوحة محلياً.</p></div>
   <h2>المنصات الرسمية</h2><div class="grid">${PLATFORMS.map(([n, u, d]) => `<a class="tile k" href="${u}" target="_blank" rel="noopener"><span class="big">${esc(n)}</span><span class="note">${esc(d)}</span></a>`).join('')}</div>
   <h2>حسب الدوري</h2><div class="box">${Object.entries(WATCH).map(([k, v]) => `<p style="margin:6px 0"><b>${esc(LG[k].n)}:</b> ${v.map(esc).join('، ')}</p>`).join('')}<p class="note">قد تتغير الحقوق من موسم لآخر — راجع موقع المنصة.</p></div>
   <h2>ليه مفيش روابط بث مجانية؟</h2><div class="box"><p style="margin:0">مواقع البث المجاني غير المرخّص بتخالف حقوق الملكية، وغالباً مليانة إعلانات مضللة وبرامج ضارة وروابطها بتقع باستمرار. التطبيق بيدلّك على البث الرسمي، وبيديك النتيجة لحظة بلحظة والأحداث والتشكيل والإحصائيات مجاناً.</p></div>`;
}

async function vNews(lg = 'mine') {
  const chips = [['mine', 'اهتماماتي'], ...MAIN.map(c => [c, LG[c].n])].map(([k, n]) => `<a class="chip${k === lg ? ' on' : ''}" href="#/news/${k}">${esc(n)}</a>`).join('');
  app.innerHTML = `<div class="hero"><h1>الأخبار</h1><p>آخر أخبار الأندية والدوريات اللي بتتابعها.</p><div class="chips scroll">${chips}</div></div><p class="load">جاري التحميل…</p>`;
  const lgs = lg === 'mine' ? [...new Set(FAV.comps.concat(FAV.teams.map(t => t.lg)))] : [lg];
  const rs = await Promise.allSettled(lgs.map(l => news(l)));
  const all = rs.filter(r => r.status === 'fulfilled').flatMap(r => r.value);
  const seen = new Set();
  const list = all.filter(n => !seen.has(n.h) && seen.add(n.h)).sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, 48);
  app.innerHTML = app.innerHTML.replace('<p class="load">جاري التحميل…</p>', '') + newsGrid(list);
}

/* ================= التوجيه ================= */
let cur = '';
async function route(silent) {
  const h = location.hash.replace(/^#\/?/, '') || 'today';
  const [v, a, b, c] = h.split('/');
  if (!silent || h !== cur) { cur = h; silent = false; }
  document.querySelectorAll('#nav a').forEach(x => x.classList.toggle('on', x.dataset.r === v || (v === 'league' && x.dataset.r === 'leagues')));
  if (!silent) { closeModal(); scrollTo(0, 0); }
  try {
    if (v === 'today') await vToday(a, silent);
    else if (v === 'week') await vWeek(a, silent);
    else if (v === 'fav') { if (!silent) await vFav(); }
    else if (v === 'leagues') vLeagues();
    else if (v === 'league') await vLeague(a, b, silent);
    else if (v === 'team') { if (!silent) await vTeam(a, b, c); }
    else if (v === 'match') await vMatch(a, b, silent);
    else if (v === 'news') { if (!silent) await vNews(a); }
    else if (v === 'watch') vWatch();
    else await vToday(0);
  } catch (e) { if (!silent) app.innerHTML += errBox(e); console.error(e); }
}
addEventListener('hashchange', () => route());
route();
// السحب للتحديث في تطبيق الأندرويد
window.nativeRefresh = () => { cache.clear(); route(); };
Promise.all(FAV.teams.map(f => resolveFav(f).catch(() => null))).then(syncNative);

// تحديث تلقائي كل دقيقة (للنتائج المباشرة)
setInterval(() => { if (!document.hidden && $('#modal').hidden) route(true); }, 60000);
const clk = () => { $('#clock').textContent = new Date().toLocaleString('ar-EG', { weekday: 'long', hour: 'numeric', minute: '2-digit' }); };
clk(); setInterval(clk, 30000);
}
