import { useEffect, useState } from 'react';
import { Download, LogOut, RotateCcw, Save, Smartphone, Watch } from 'lucide-react';
import { useStore } from '../store.js';
import { twinApi, wearableApi } from '../api.js';
import { computeBmi } from '../utils/twinHelpers.js';

export default function ProfilePage() {
  const { user, snapshot, timeline, insights, saving, updateProfile, resetDemo, logout, notify } =
    useStore();

  const [form, setForm] = useState({
    name: user?.name || 'Arjun',
    email: user?.email || '',
    age: user?.age || 24,
    sex: user?.sex || 'Male',
    heightCm: user?.heightCm || 178,
    weightKg: user?.weightKg || 72,
    goal: user?.goal || 'GENERAL_HEALTH'
  });
  const [wearableStatus, setWearableStatus] = useState(null);
  const [selectedWearable, setSelectedWearable] = useState(null);

  useEffect(() => {
    twinApi
      .profile()
      .then((r) => {
        if (r.data?.user) setForm((prev) => ({ ...prev, ...r.data.user }));
      })
      .catch(() => {});
    wearableApi.status()
      .then((r) => setWearableStatus(r.data?.integrations || []))
      .catch(() => setWearableStatus(null));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    await updateProfile({
      name: form.name,
      age: Number(form.age),
      sex: form.sex,
      heightCm: Number(form.heightCm),
      weightKg: Number(form.weightKg),
      goal: form.goal
    });
  };

  const exportReport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: form,
      latestSnapshot: snapshot,
      timeline,
      insights
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bodyverse-twin-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Twin telemetry report downloaded.');
  };

  const bmi = computeBmi(form.heightCm, form.weightKg);
  const proteinTarget = Math.round(Number(form.weightKg || 70) * 1.2);

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <div className="brand">SUBJECT CALIBRATION</div>
          <h1>Digital Twin Profile</h1>
        </div>
      </div>

      <div className="profile-layout">
        <form className="profile-form panel" onSubmit={submit}>
          <label>
            Full name
            <input
              value={form.name || ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              minLength={2}
            />
          </label>

          <label>
            Email
            <input value={form.email || ''} disabled />
          </label>

          <label>
            Age
            <input
              type="number"
              min="10"
              max="120"
              value={form.age || ''}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
            />
          </label>

          <label>
            Sex
            <select
              value={form.sex || 'Male'}
              onChange={(e) => setForm({ ...form, sex: e.target.value })}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label>
            Height (cm)
            <input
              type="number"
              min="100"
              max="250"
              value={form.heightCm || ''}
              onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
            />
          </label>

          <label>
            Weight (kg)
            <input
              type="number"
              min="30"
              max="300"
              step="0.5"
              value={form.weightKg || ''}
              onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
            />
          </label>

          <label className="wide">
            Optimization goal
            <select
              value={form.goal || 'GENERAL_HEALTH'}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
            >
              <option value="GENERAL_HEALTH">General Health &amp; Longevity</option>
              <option value="FAT_LOSS">Fat Loss &amp; Metabolic Efficiency</option>
              <option value="MUSCLE_GAIN">Muscle Gain &amp; Hypertrophy</option>
              <option value="ENDURANCE">Cardiovascular Endurance</option>
            </select>
          </label>

          <button type="submit" className="primary wide" disabled={saving}>
            <Save size={14} /> {saving ? 'Saving calibration...' : 'Save profile & recalibrate'}
          </button>
        </form>

        <aside className="panel profile-summary">
          <div className="panel-title">
            <span>Calibrated thresholds</span>
          </div>

          <div className="profile-kpis">
            <div className="metric">
              <strong>{bmi || '--'}</strong>
              <span>BMI Index</span>
            </div>
            <div className="metric">
              <strong>{proteinTarget}g</strong>
              <span>Min Protein (1.2g/kg)</span>
            </div>
            <div className="metric">
              <strong>{snapshot?.overallScore ?? 85}%</strong>
              <span>Current Twin %</span>
            </div>
            <div className="metric">
              <strong>{timeline.length}</strong>
              <span>Tracked Days</span>
            </div>
          </div>

          <p className="muted-note">
            Updating your body weight recalculates your 1.2g/kg muscular repair threshold (rules
            R10 &amp; R11) across your digital twin.
          </p>

          <div className="wearable-card">
            <div className="panel-title"><span>Smartwatch connections</span></div>
            <div className="wearable-list">
              {(wearableStatus || []).map((integration) => (
                <button
                  type="button"
                  className={`wearable-row ${selectedWearable === integration.id ? 'active' : ''}`}
                  key={integration.id}
                  onClick={() => setSelectedWearable((current) => current === integration.id ? null : integration.id)}
                >
                  <div className="wearable-heading">
                    <div className="wearable-icon"><Watch size={18} /></div>
                    <div>
                      <strong>{integration.name}</strong>
                      <span className={integration.connected ? 'connected' : 'disconnected'}>
                        {integration.connected ? 'Connected' : 'Not connected'}
                      </span>
                    </div>
                  </div>
                  {integration.connected && (
                    <span className="wearable-sync-time">
                      {integration.lastSyncedAt ? new Date(integration.lastSyncedAt).toLocaleString() : 'Synced'}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {selectedWearable && (
              <div className="wearable-setup">
                <Smartphone size={16} />
                <p>
                  Connect through an approved phone companion app or health platform. Bodyverse
                  accepts normalized sleep, steps, workout, resting heart rate, HRV, calories,
                  and standing data from Apple Health, Android Health Connect, Samsung Health,
                  Fitbit, Garmin, or another compatible bridge.
                </p>
              </div>
            )}
          </div>

          <div className="profile-actions">
            <button type="button" className="secondary full-btn" onClick={exportReport}>
              <Download size={14} /> Export 14-day twin report (JSON)
            </button>
            <button type="button" className="secondary full-btn" onClick={resetDemo}>
              <RotateCcw size={14} /> Reset 14-day demo story
            </button>
            <button type="button" className="danger-btn full-btn" onClick={logout}>
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
