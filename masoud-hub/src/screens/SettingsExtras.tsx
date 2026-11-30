import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { db, getKV, setKV } from '../db';
import { toast } from '../components/ui';
import { aiComplete } from '../lib/ai';
import { getSettingsSync, saveSettings, type AIProvider } from '../lib/settings';
import { biometricAvailable, getLock, setPin, updateLock, type LockConfig } from '../lib/lock';

// ---------------- AI: connect in one minute ----------------

const PROVIDERS: { id: AIProvider; name: string; url: string; prefix: string; free?: boolean; steps: string }[] = [
  { id: 'gemini', name: 'Gemini', url: 'https://aistudio.google.com/app/apikey', prefix: 'AIza', free: true, steps: 'سجّل بحساب جوجل ← Create API key ← انسخ' },
  { id: 'claude', name: 'Claude', url: 'https://console.anthropic.com/settings/keys', prefix: 'sk-ant-', steps: 'اعمل حساب واشحن رصيد ← Create Key ← انسخ' },
  { id: 'openai', name: 'ChatGPT', url: 'https://platform.openai.com/api-keys', prefix: 'sk-', steps: 'اشحن رصيد من Billing ← Create new secret key ← انسخ' },
];

/** Detects the provider from the key's prefix. */
export function detectProvider(key: string): AIProvider | null {
  const k = key.trim();
  if (k.startsWith('sk-ant-')) return 'claude';
  if (k.startsWith('AIza')) return 'gemini';
  if (k.startsWith('sk-')) return 'openai';
  return null;
}

export function AIConnect() {
  const [s, setS] = useState(getSettingsSync());
  const [busy, setBusy] = useState(false);
  const has = (p: AIProvider) => Boolean({ claude: s.ai.claudeKey, openai: s.ai.openaiKey, gemini: s.ai.geminiKey }[p]);

  const useKey = async (raw: string) => {
    const key = raw.trim();
    const p = detectProvider(key);
    if (!p) return toast('ده مش شكل مفتاح Claude أو Gemini أو ChatGPT');
    const field = { claude: 'claudeKey', openai: 'openaiKey', gemini: 'geminiKey' }[p] as 'claudeKey';
    const next = { ...s, ai: { ...s.ai, [field]: key, provider: has(s.ai.provider) ? s.ai.provider : p } };
    setS(next);
    await saveSettings(next);
    setBusy(true);
    try {
      const r = await aiComplete('Reply with one short friendly sentence in Egyptian Arabic.', 'قول أهلاً', p);
      toast(`✔ ${PROVIDERS.find((x) => x.id === p)!.name} اتربط: ${r.slice(0, 60)}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'المفتاح متحفظ بس الاختبار فشل');
    } finally {
      setBusy(false);
    }
  };

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (!t) return toast('الحافظة فاضية — انسخ المفتاح الأول');
      useKey(t);
    } catch {
      const t = prompt('الزق المفتاح هنا');
      if (t) useKey(t);
    }
  };

  return (
    <div className="card gold">
      <h3>🤖 اربط الذكاء الاصطناعي في دقيقة</h3>
      <div className="muted">١) افتح صفحة المفتاح ٢) اعمل مفتاح وانسخه ٣) ارجع ودوس «الزق المفتاح» — التطبيق بيعرف لوحده هو بتاع مين وبيجرّبه.</div>
      <div className="ai-cards">
        {PROVIDERS.map((p) => (
          <div key={p.id} className={`ai-card ${has(p.id) ? 'ok' : ''}`}>
            <div className="row">
              <b className="grow">{p.name}</b>
              {has(p.id) ? <span className="tag teal">✓ متربط</span> : p.free ? <span className="tag p2">مجاني</span> : null}
            </div>
            <div className="muted" style={{ fontSize: 12, margin: '4px 0 8px' }}>
              {p.steps}
            </div>
            <button className="btn sm block" onClick={() => window.open(p.url, '_blank')}>
              افتح صفحة المفتاح ↗
            </button>
          </div>
        ))}
      </div>
      <button className="btn primary block" style={{ marginTop: 10 }} disabled={busy} onClick={paste}>
        {busy ? 'بيجرّب…' : '📋 الزق المفتاح'}
      </button>
      {[s.ai.claudeKey, s.ai.geminiKey, s.ai.openaiKey].filter(Boolean).length > 1 && (
        <div className="row" style={{ marginTop: 10 }}>
          <span className="muted grow">الأساسي للكتابة:</span>
          {PROVIDERS.filter((p) => has(p.id)).map((p) => (
            <button
              key={p.id}
              className={`chip ${s.ai.provider === p.id ? 'active' : ''}`}
              onClick={async () => {
                const next = { ...s, ai: { ...s.ai, provider: p.id } };
                setS(next);
                await saveSettings(next);
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- security ----------------

export function SecurityCard() {
  const [l, setL] = useState<LockConfig | null>(null);
  const [bio, setBio] = useState(false);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [setting, setSetting] = useState(false);
  useEffect(() => {
    getLock().then(setL);
    biometricAvailable().then(setBio);
  }, []);
  if (!l) return null;
  const reload = () => getLock().then(setL);
  return (
    <div className="card">
      <h3>🔒 حماية التطبيق</h3>
      <div className="muted">التطبيق بيقفل برمز سري وبصمتك. بياناتك على موبايلك بس، ومحدش يقدر يفتحها من غيرك.</div>
      <label>إيميلك أو رقمك (بيظهر على شاشة القفل وفي اسم النسخة الاحتياطية)</label>
      <div className="grid2">
        <input className="ltr" type="email" placeholder="you@gmail.com" value={l.email ?? ''} onChange={(e) => (setL({ ...l, email: e.target.value }), updateLock({ email: e.target.value }))} />
        <input className="ltr" type="tel" placeholder="+20 1…" value={l.phone ?? ''} onChange={(e) => (setL({ ...l, phone: e.target.value }), updateLock({ phone: e.target.value }))} />
      </div>
      {!setting ? (
        <div className="row wrap" style={{ marginTop: 12 }}>
          <button className="btn sm primary" onClick={() => setSetting(true)}>
            {l.enabled ? 'غيّر الرمز' : 'فعّل القفل برمز'}
          </button>
          {l.enabled && (
            <button
              className="btn sm danger"
              onClick={async () => {
                await updateLock({ enabled: false });
                reload();
                toast('القفل اتلغى');
              }}
            >
              إلغاء القفل
            </button>
          )}
        </div>
      ) : (
        <div className="grid2" style={{ marginTop: 12 }}>
          <input className="ltr" inputMode="numeric" type="password" maxLength={6} placeholder="رمز ٤-٦ أرقام" value={pin1} onChange={(e) => setPin1(e.target.value.replace(/\D/g, ''))} />
          <input className="ltr" inputMode="numeric" type="password" maxLength={6} placeholder="أكّد الرمز" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} />
          <button
            className="btn primary"
            onClick={async () => {
              if (pin1.length < 4) return toast('الرمز ٤ أرقام على الأقل');
              if (pin1 !== pin2) return toast('الرمزين مش زي بعض');
              await setPin(pin1);
              setPin1('');
              setPin2('');
              setSetting(false);
              reload();
              toast('🔒 القفل اتفعّل');
            }}
          >
            حفظ
          </button>
          <button className="btn ghost" onClick={() => setSetting(false)}>
            إلغاء
          </button>
        </div>
      )}
      {l.enabled && bio && (
        <label className="row" style={{ gap: 8, marginTop: 12 }}>
          <input type="checkbox" checked={l.biometric} onChange={async (e) => (await updateLock({ biometric: e.target.checked }), reload())} />
          <span>افتح بالبصمة / الوش</span>
        </label>
      )}
    </div>
  );
}

// ---------------- backup ----------------

async function buildBackup() {
  const dump: Record<string, unknown> = { app: 'masoud-hub', version: 2, exportedAt: new Date().toISOString() };
  for (const t of db.tables) {
    if (t.name === 'audioChunks') continue; // audio stays on the phone; transcripts are in recordings
    const rows = await t.toArray();
    dump[t.name] = t.name === 'kv' ? rows.filter((r: { key: string }) => r.key !== 'settings' && r.key !== 'lock') : rows;
  }
  return JSON.stringify(dump);
}

export async function backupToDrive() {
  const json = await buildBackup();
  const lock = await getLock();
  const who = (lock.email || lock.phone || 'masoud').replace(/[^\w@.+-]/g, '');
  const name = `masoud-hub-${who}-${new Date().toISOString().slice(0, 10)}.json`;
  if (Capacitor.isNativePlatform()) {
    const f = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'نسخة احتياطية — Masoud Hub', text: 'احفظها على Google Drive', files: [f.uri], dialogTitle: 'اختار Drive' });
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = name;
    a.click();
  }
  await setKV('lastBackup', Date.now());
}

export async function restoreBackup(file: File) {
  const dump = JSON.parse(await file.text());
  if (dump.app !== 'masoud-hub') throw new Error('الملف ده مش نسخة احتياطية من التطبيق');
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) if (Array.isArray(dump[t.name])) await t.bulkPut(dump[t.name]);
  });
}

export function BackupCard() {
  const [last, setLast] = useState<number>(0);
  useEffect(() => {
    getKV<number>('lastBackup', 0).then(setLast);
  }, []);
  return (
    <div className="card">
      <h3>☁️ النسخة الاحتياطية — Google Drive</h3>
      <div className="muted">
        كل بياناتك (المهام، اليوميات، المصروفات، الحفظ والورد، التسجيلات المكتوبة…) في ملف واحد. دوس «احفظ على Drive» واختار Google Drive. ولو غيّرت الموبايل: سطّب التطبيق ودوس «استرجاع» واختار الملف من Drive.
      </div>
      <div className="muted" style={{ marginTop: 6 }}>
        وكمان أندرويد بياخد نسخة تلقائية من التطبيق على حساب جوجل بتاعك لو «النسخ الاحتياطي من Google» متفعّل في إعدادات الموبايل.
      </div>
      {last > 0 && <div className="muted" style={{ marginTop: 6 }}>آخر نسخة: {new Date(last).toLocaleString('ar-EG')}</div>}
      <div className="row" style={{ marginTop: 10 }}>
        <button
          className="btn sm primary"
          onClick={async () => {
            try {
              await backupToDrive();
              setLast(Date.now());
            } catch (e) {
              toast(String(e));
            }
          }}
        >
          ⬆ احفظ على Drive
        </button>
        <label className="btn sm" style={{ margin: 0, color: 'inherit', fontSize: 13 }}>
          ⬇ استرجاع
          <input
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await restoreBackup(f);
                toast('✔ بياناتك رجعت');
              } catch (err) {
                toast(err instanceof Error ? err.message : 'ملف غلط');
              }
            }}
          />
        </label>
      </div>
    </div>
  );
}
