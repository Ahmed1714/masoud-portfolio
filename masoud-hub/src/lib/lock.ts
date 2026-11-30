/**
 * App lock: a PIN (stored only as a salted SHA-256 hash) plus optional fingerprint /
 * face unlock. Asked when the app opens and when it comes back after a minute away.
 */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { getKV, setKV } from '../db';

export interface LockConfig {
  enabled: boolean;
  salt: string;
  hash: string;
  biometric: boolean;
  /** owner identity shown on the lock screen and used to label backups */
  email?: string;
  phone?: string;
}

const EMPTY: LockConfig = { enabled: false, salt: '', hash: '', biometric: false };
export const getLock = () => getKV<LockConfig>('lock', EMPTY);

async function sha(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function setPin(pin: string, extra: Partial<LockConfig> = {}) {
  const salt = crypto.getRandomValues(new Uint32Array(4)).join('-');
  const cur = await getLock();
  await setKV('lock', { ...cur, ...extra, enabled: true, salt, hash: await sha(`${salt}:${pin}`) });
}

export async function checkPin(pin: string) {
  const l = await getLock();
  return l.enabled && (await sha(`${l.salt}:${pin}`)) === l.hash;
}

export async function updateLock(p: Partial<LockConfig>) {
  await setKV('lock', { ...(await getLock()), ...p });
}

export async function biometricAvailable() {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    return (await NativeBiometric.isAvailable()).isAvailable;
  } catch {
    return false;
  }
}

export async function biometricUnlock(): Promise<boolean> {
  try {
    await NativeBiometric.verifyIdentity({ reason: 'افتح Masoud Hub', title: 'Masoud Hub', subtitle: 'بصمتك أو وشّك', negativeButtonText: 'استخدم الرمز' });
    return true;
  } catch {
    return false;
  }
}

// ---------------- lock state ----------------

let locked = false;
const subs = new Set<(l: boolean) => void>();
const set = (l: boolean) => {
  locked = l;
  subs.forEach((f) => f(l));
};
export const isLocked = () => locked;
export function subscribeLock(fn: (l: boolean) => void) {
  subs.add(fn);
  fn(locked);
  return () => void subs.delete(fn);
}
export const unlock = () => set(false);

export async function initLock() {
  const l = await getLock();
  if (l.enabled) set(true);
  let away = 0;
  try {
    App.addListener('appStateChange', async ({ isActive }) => {
      if (!isActive) away = Date.now();
      else if (away && Date.now() - away > 60000 && (await getLock()).enabled) set(true);
    });
  } catch {
    /* web */
  }
}
