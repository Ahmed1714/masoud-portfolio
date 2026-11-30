import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { biometricUnlock, checkPin, getLock, subscribeLock, unlock, type LockConfig } from '../lib/lock';
import { Logo } from './brand';

export function LockScreen() {
  const [locked, setLocked] = useState(false);
  const [cfg, setCfg] = useState<LockConfig | null>(null);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);

  useEffect(() => subscribeLock(setLocked), []);
  useEffect(() => {
    if (!locked) return;
    setPin('');
    getLock().then((c) => {
      setCfg(c);
      if (c.biometric) biometricUnlock().then((ok) => ok && unlock());
    });
  }, [locked]);

  if (!locked) return null;

  const press = async (d: string) => {
    const next = (pin + d).slice(0, 6);
    setPin(next);
    setErr(false);
    if (next.length >= 4 && (await checkPin(next))) {
      unlock();
    } else if (next.length === 6) {
      setErr(true);
      navigator.vibrate?.(200);
      setTimeout(() => setPin(''), 400);
    }
  };

  return createPortal(
    <div className="lock">
      <div className="glow g1" />
      <Logo size={64} />
      <div className="eyebrow" style={{ marginTop: 14 }}>
        Masoud Hub
      </div>
      {cfg?.email || cfg?.phone ? <div className="muted" style={{ marginTop: 4 }}>{cfg.email || cfg.phone}</div> : null}
      <div className={`pin-dots ${err ? 'shake' : ''}`}>
        {Array.from({ length: Math.max(4, pin.length) }, (_, i) => (
          <i key={i} className={i < pin.length ? 'on' : ''} />
        ))}
      </div>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button onClick={() => cfg?.biometric && biometricUnlock().then((ok) => ok && unlock())} aria-label="البصمة">
          {cfg?.biometric ? '☝' : ''}
        </button>
        <button onClick={() => press('0')}>0</button>
        <button onClick={() => setPin(pin.slice(0, -1))} aria-label="مسح">
          ⌫
        </button>
      </div>
    </div>,
    document.body,
  );
}
