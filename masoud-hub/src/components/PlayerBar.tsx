import { useEffect, useState } from 'react';
import { getPlayer, skip, stopPlayer, subscribePlayer, togglePause, type PlayerState } from '../lib/player';
import { loadMushaf, type Mushaf } from '../lib/mushaf';
import { toArabicDigits } from '../lib/quran';
import { reciterById } from '../lib/reciters';
import { Icon } from './brand';
import { toast } from './ui';

/** Mini player shown above the bottom bar while anything is playing. */
export function PlayerBar() {
  const [p, setP] = useState<PlayerState>(getPlayer());
  const [m, setM] = useState<Mushaf | null>(null);
  useEffect(() => subscribePlayer(setP), []);
  useEffect(() => {
    if (p.plan?.kind === 'ayahs' && !m) loadMushaf().then(setM);
  }, [p.plan, m]);
  useEffect(() => {
    if (p.error) toast(p.error);
  }, [p.error]);
  if (!p.plan) return null;

  let line2 = '';
  if (p.plan.kind === 'ayahs') {
    const r = reciterById(p.plan.reciterId);
    if (m && p.current) {
      const [s, a] = m.keyOf(p.current);
      line2 = `${m.quran[s - 1].name} ${toArabicDigits(a)}`;
    }
    const reps = [
      p.plan.ayahRepeat !== 1 ? `🔁 ${toArabicDigits(p.ayahRep)}/${p.plan.ayahRepeat ? toArabicDigits(p.plan.ayahRepeat) : '∞'}` : '',
      p.plan.rangeRepeat !== 1 ? `📄 ${toArabicDigits(p.rangeRep)}/${p.plan.rangeRepeat ? toArabicDigits(p.plan.rangeRepeat) : '∞'}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    line2 = [line2, r.name.split('—')[0].trim(), reps].filter(Boolean).join(' · ');
  } else line2 = p.plan.subtitle;

  const open = () => {
    if (p.plan?.kind === 'ayahs' && m && p.current) location.hash = `#/quran?read=${m.pageOfAyah[p.current]}&mode=read`;
    else location.hash = '#/quran?tab=radio';
  };

  return (
    <div className="player-bar">
      <div className={`pb-eq ${p.playing ? 'on' : ''}`} onClick={open}>
        <i />
        <i />
        <i />
      </div>
      <div className="grow" onClick={open} style={{ minWidth: 0 }}>
        <div className="pb-title">{p.loading ? 'بيحمّل…' : p.plan.title}</div>
        <div className="pb-sub">{line2}</div>
      </div>
      {p.plan.kind === 'ayahs' && (
        <button className="icon-btn" onClick={() => skip(-1)} aria-label="السابقة">
          <Icon name="back" size={18} />
        </button>
      )}
      <button className="icon-btn gold" onClick={() => togglePause()} aria-label={p.playing ? 'إيقاف مؤقت' : 'تشغيل'}>
        <Icon name={p.playing ? 'pause' : 'play'} size={18} />
      </button>
      {p.plan.kind === 'ayahs' && (
        <button className="icon-btn" onClick={() => skip(1)} aria-label="التالية">
          <Icon name="back" size={18} style={{ transform: 'scaleX(-1)' }} />
        </button>
      )}
      <button className="icon-btn" onClick={() => stopPlayer()} aria-label="إيقاف">
        <Icon name="stop" size={14} />
      </button>
    </div>
  );
}
