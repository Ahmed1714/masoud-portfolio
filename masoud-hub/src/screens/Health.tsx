import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Capacitor } from '@capacitor/core';
import { toast } from '../components/ui';
import { requestReminderPermission } from '../lib/schedule';
import {
  addWater,
  cachedSteps,
  connectHealth,
  DEFAULT_HEALTH,
  getHealthPrefs,
  getWater,
  healthAvailable,
  openHealthSettings,
  setHealthPrefs,
  stepsByDay,
  waterHistory,
  type HealthPrefs,
} from '../lib/health';

const dayName = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('ar-EG', { weekday: 'narrow' });

function Bars({ data, goal, color }: { data: { day: string; v: number }[]; goal: number; color: string }) {
  const max = Math.max(goal, ...data.map((x) => x.v), 1);
  return (
    <div className="bars7">
      {data.map((x) => (
        <div key={x.day} className="bar7">
          <div className="bar7-track">
            <i style={{ height: `${(x.v / max) * 100}%`, background: x.v >= goal ? 'var(--teal)' : color }} />
            <span className="goal-line" style={{ bottom: `${(goal / max) * 100}%` }} />
          </div>
          <small>{dayName(x.day)}</small>
        </div>
      ))}
    </div>
  );
}

export function HealthScreen() {
  const [p, setP] = useState<HealthPrefs>(DEFAULT_HEALTH);
  const water = useLiveQuery(() => getWater(), []) ?? 0;
  const wHist = useLiveQuery(() => waterHistory(7), [water]) ?? [];
  const [steps, setSteps] = useState<{ day: string; steps: number }[]>([]);
  const [hc, setHc] = useState<{ ok: boolean; reason?: string } | null>(null);
  const [settings, setSettings] = useState(false);

  useEffect(() => {
    getHealthPrefs().then(setP);
    cachedSteps().then(setSteps);
    healthAvailable().then(setHc);
  }, []);
  useEffect(() => {
    if (p.healthConnect) stepsByDay(7).then(setSteps).catch(() => {});
  }, [p.healthConnect]);

  const glasses = Math.round(water / p.glassMl);
  const goalGlasses = Math.round(p.waterGoalMl / p.glassMl);
  const pct = Math.min(100, Math.round((water / p.waterGoalMl) * 100));
  const todaySteps = steps[steps.length - 1]?.steps ?? 0;

  const save = async (next: HealthPrefs) => {
    setP(next);
    if (next.waterReminders) await requestReminderPermission();
    await setHealthPrefs(next);
  };

  return (
    <>
      {/* ---------- water ---------- */}
      <div className="card gold water-card">
        <div className="eyebrow">Water · المية</div>
        <div className="row" style={{ marginTop: 10, alignItems: 'center' }}>
          <div className="glass" style={{ ['--fill' as string]: `${pct}%` }}>
            <div className="glass-water" />
            <span>{pct}%</span>
          </div>
          <div className="grow">
            <div style={{ fontSize: 28, fontWeight: 500 }}>
              {(water / 1000).toFixed(water % 1000 ? 2 : 1)} <span className="muted">/ {p.waterGoalMl / 1000} لتر</span>
            </div>
            <div className="muted">
              {glasses} من {goalGlasses} كوباية ({p.glassMl} مل)
            </div>
            <div className="row" style={{ marginTop: 12, gap: 8 }}>
              <button className="btn sm ghost" onClick={() => addWater(-p.glassMl)}>
                −
              </button>
              <button
                className="btn primary grow"
                onClick={async () => {
                  const n = await addWater(p.glassMl);
                  navigator.vibrate?.(20);
                  if (n >= p.waterGoalMl && n - p.glassMl < p.waterGoalMl) toast('💧 خلصت هدف المية النهارده!');
                }}
              >
                + كوباية
              </button>
            </div>
          </div>
        </div>
        <Bars data={wHist.map((x) => ({ day: x.day, v: x.ml }))} goal={p.waterGoalMl} color="#4aa8ff" />
      </div>

      {/* ---------- steps ---------- */}
      <div className="card steps-card">
        <div className="eyebrow">Steps · الخطوات</div>
        {p.healthConnect ? (
          <>
            <div className="row" style={{ marginTop: 8 }}>
              <div className="grow">
                <div style={{ fontSize: 30, fontWeight: 500 }}>{todaySteps.toLocaleString('ar-EG')}</div>
                <div className="muted">من {p.stepsGoal.toLocaleString('ar-EG')} خطوة · {((todaySteps * 0.75) / 1000).toFixed(1)} كم تقريبًا</div>
              </div>
              <button className="btn sm ghost" onClick={() => stepsByDay(7).then(setSteps).then(() => toast('اتحدّث'))}>
                ↻
              </button>
            </div>
            <div className="progress" style={{ margin: '10px 0' }}>
              <i style={{ width: `${Math.min(100, (todaySteps / p.stepsGoal) * 100)}%` }} />
            </div>
            <Bars data={steps.map((x) => ({ day: x.day, v: x.steps }))} goal={p.stepsGoal} color="var(--gold)" />
            <button className="btn sm ghost" style={{ marginTop: 8 }} onClick={() => openHealthSettings()}>
              إعدادات Health Connect
            </button>
          </>
        ) : (
          <>
            <div className="muted" style={{ marginTop: 8 }}>
              اربط <b>Health Connect</b> عشان الخطوات تتجاب من الموبايل والساعة. تطبيق الساعة (Samsung Health أو Google Fit/Fitbit أو Mi Fitness أو Huawei Health…) لازم يكون متفعّل فيه المزامنة مع Health Connect.
            </div>
            {hc && !hc.ok && Capacitor.isNativePlatform() && (
              <div className="muted" style={{ marginTop: 6, color: 'var(--gold)' }}>
                Health Connect مش متسطّب أو محتاج تحديث — نزّله من Google Play.
              </div>
            )}
            <button
              className="btn primary block"
              style={{ marginTop: 12 }}
              disabled={!hc?.ok}
              onClick={async () => {
                try {
                  const ok = await connectHealth();
                  if (ok) {
                    setP({ ...p, healthConnect: true });
                    toast('✔ اتربط');
                  } else toast('محتاج توافق على قراءة الخطوات');
                } catch (e) {
                  toast(String(e));
                }
              }}
            >
              🔗 اربط Health Connect
            </button>
            {!Capacitor.isNativePlatform() && <div className="muted" style={{ marginTop: 6 }}>الربط بيشتغل من التطبيق على الموبايل.</div>}
          </>
        )}
      </div>

      <button className="btn block ghost" onClick={() => setSettings(!settings)}>
        ⚙️ الأهداف والتذكير
      </button>
      {settings && (
        <div className="card" style={{ marginTop: 10 }}>
          <div className="grid2">
            <div>
              <label className="muted">هدف المية (لتر)</label>
              <input type="number" step={0.25} value={p.waterGoalMl / 1000} onChange={(e) => save({ ...p, waterGoalMl: Math.round(Number(e.target.value) * 1000) || 2500 })} />
            </div>
            <div>
              <label className="muted">حجم الكوباية (مل)</label>
              <input type="number" step={50} value={p.glassMl} onChange={(e) => save({ ...p, glassMl: Number(e.target.value) || 250 })} />
            </div>
            <div>
              <label className="muted">هدف الخطوات</label>
              <input type="number" step={500} value={p.stepsGoal} onChange={(e) => save({ ...p, stepsGoal: Number(e.target.value) || 8000 })} />
            </div>
            <div>
              <label className="muted">ذكّرني كل</label>
              <select value={p.everyHours} onChange={(e) => save({ ...p, everyHours: Number(e.target.value) })}>
                {[1, 2, 3].map((h) => (
                  <option key={h} value={h}>
                    {h === 1 ? 'ساعة' : `${h} ساعات`}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="row" style={{ gap: 8, marginTop: 12 }}>
            <input type="checkbox" checked={p.waterReminders} onChange={(e) => save({ ...p, waterReminders: e.target.checked })} />
            <span>
              تذكير بالمية من {p.remindFrom} الصبح لـ {p.remindTo - 12} بالليل
            </span>
          </label>
        </div>
      )}
    </>
  );
}
