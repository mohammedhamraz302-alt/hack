import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Play, RotateCcw, Save, Sparkles, Trash2 } from 'lucide-react';
import BodyTwin from '../components/BodyTwin/BodyTwin.jsx';
import { SYSTEM_META, SYSTEM_ORDER, colorFor } from '../components/BodyTwin/twinMeta.js';
import { useStore } from '../store.js';
import { twinApi } from '../api.js';
import { DEFAULT_LOG, extractLogValues, extractTwinState, formatShortDate } from '../utils/twinHelpers.js';

const SIM_CONTROLS = [
  ['sleepHrs', 'Sleep', 0, 14, 0.5, 'h'],
  ['sleepQuality', 'Sleep quality', 1, 10, 1, '/10'],
  ['sitHrs', 'Sitting', 0, 20, 0.5, 'h'],
  ['steps', 'Steps', 0, 22000, 500, ''],
  ['workoutMin', 'Workout', 0, 180, 5, 'm'],
  ['proteinG', 'Protein', 0, 260, 5, 'g'],
  ['waterL', 'Water', 0, 6, 0.2, 'L'],
  ['stress', 'Stress', 1, 10, 1, '/10'],
  ['screenHrs', 'Screen', 0, 20, 0.5, 'h'],
  ['caffeineMg', 'Caffeine', 0, 700, 25, 'mg'],
  ['alcoholUnits', 'Alcohol', 0, 10, 0.5, 'u']
];

const SIM_PRESETS = [
  {
    label: 'Restore & Recover',
    name: 'Optimal Recovery Plan',
    values: { sleepHrs: 8.5, sleepQuality: 9, sitHrs: 4, steps: 10500, workoutMin: 45, proteinG: 140, waterL: 3, stress: 2, screenHrs: 4, caffeineMg: 120, alcoholUnits: 0 }
  },
  {
    label: 'Burnout Stress',
    name: 'High-Stress Crash',
    values: { sleepHrs: 4.5, sleepQuality: 3, sitHrs: 11, steps: 1800, workoutMin: 0, proteinG: 65, waterL: 1.2, stress: 9, screenHrs: 10, caffeineMg: 450, alcoholUnits: 3 }
  },
  {
    label: 'Desk Fix',
    name: 'Active Desk Day',
    values: { sleepHrs: 7.5, sleepQuality: 8, sitHrs: 4.5, steps: 12000, workoutMin: 50, proteinG: 135, waterL: 2.8, stress: 3, screenHrs: 5, caffeineMg: 150, alcoholUnits: 0 }
  }
];

const DELTA_ROWS = [
  { key: 'overallScore', label: 'Overall Health', unit: '%', invert: false },
  { key: 'recoveryPct', label: 'Recovery', unit: '%', invert: false },
  { key: 'energyLevel', label: 'Energy', unit: '%', invert: false },
  { key: 'postureRisk', label: 'Posture Risk', unit: '%', invert: true },
  { key: 'fitnessTrend', label: 'Fitness Trend', unit: '%', invert: false },
  { key: 'restingHr', label: 'Resting HR', unit: ' bpm', invert: true },
  { key: 'hrv', label: 'HRV', unit: ' ms', invert: false },
  ...SYSTEM_ORDER.map((id) => ({ key: id, label: SYSTEM_META[id].short, unit: '%', invert: false }))
];

export default function WhatIfPage() {
  const {
    snapshot,
    timeline,
    savedScenarios,
    saving,
    saveScenario,
    deleteScenario,
    saveLog,
    loadDemo
  } = useStore();

  const [baseIdx, setBaseIdx] = useState(() => Math.max(0, timeline.length - 1));
  const effectiveIdx = timeline.length ? Math.min(baseIdx, timeline.length - 1) : 0;
  const baseSnapshot = timeline[effectiveIdx] || snapshot;
  const baseKey = baseSnapshot?.id || `base-${effectiveIdx}`;
  const baseDate =
    baseSnapshot?.log?.date?.slice(0, 10) ||
    baseSnapshot?.date?.slice(0, 10) ||
    new Date().toISOString().slice(0, 10);

  const [draftState, setDraftState] = useState(null); // { key: string, values: object } | null
  const [scenarioName, setScenarioName] = useState('Optimal Recovery Plan');
  const [result, setResult] = useState(null);
  const [simRunning, setSimRunning] = useState(false);
  const [view, setView] = useState('front');
  const [mode, setMode] = useState('internal');
  const [selectedSys, setSelectedSys] = useState('cardio');
  const simulationRequestId = useRef(0);

  const overrides = useMemo(
    () =>
      draftState && draftState.key === baseKey
        ? draftState.values
        : extractLogValues(baseSnapshot),
    [draftState, baseKey, baseSnapshot]
  );

  const runSimulation = useCallback(
    async (customOverrides, customDate) => {
      const requestId = ++simulationRequestId.current;
      setSimRunning(true);
      try {
        const { data } = await twinApi.whatif({
          baseDate: customDate,
          overrides: customOverrides
        });
        if (requestId === simulationRequestId.current) setResult(data);
      } catch (error) {
        if (requestId === simulationRequestId.current) {
          useStore.getState().notify(error.message || 'Simulation failed', 'error');
        }
      } finally {
        if (requestId === simulationRequestId.current) setSimRunning(false);
      }
    },
    []
  );

  // Instant live simulation whenever base day or sliders change
  useEffect(() => {
    const id = setTimeout(() => {
      runSimulation(overrides, baseDate);
    }, 160);
    return () => clearTimeout(id);
  }, [overrides, baseDate, runSimulation]);

  const setField = (key, value) => {
    setDraftState({
      key: baseKey,
      values: { ...overrides, [key]: Number(value) }
    });
  };

  const applyPreset = (preset) => {
    setScenarioName(preset.name);
    setDraftState({
      key: baseKey,
      values: { ...overrides, ...preset.values }
    });
  };

  const handleReset = () => {
    const baseline = extractLogValues(baseSnapshot);
    simulationRequestId.current += 1;
    setDraftState(null);
    setScenarioName('Optimal Recovery Plan');
    setResult(null);
    runSimulation(baseline, baseDate);
  };

  const handleSaveScenario = async () => {
    await saveScenario({
      baseDate,
      overrides,
      name: scenarioName.trim() || 'Lifestyle scenario'
    });
  };

  const handleApplyToDay = async () => {
    const payload = {
      ...DEFAULT_LOG,
      ...(baseSnapshot?.log || {}),
      ...overrides,
      date: baseDate
    };
    delete payload.id;
    delete payload.userId;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.restingHr;
    delete payload.hrv;
    const saved = await saveLog(payload);
    if (saved) {
      setDraftState(null);
      await loadDemo();
    }
  };

  const loadSavedScenario = (sc) => {
    const matchingIdx = timeline.findIndex(
      (s) => s.date.slice(0, 10) === sc.baseDate.slice(0, 10)
    );
    const targetIdx = matchingIdx >= 0 ? matchingIdx : effectiveIdx;
    const targetSnap = timeline[targetIdx] || baseSnapshot;
    const targetKey = targetSnap?.id || `base-${targetIdx}`;
    const nextOverrides = { ...extractLogValues(targetSnap), ...(sc.overridesJson || {}) };
    if (matchingIdx >= 0) setBaseIdx(matchingIdx);
    setScenarioName(sc.name);
    setDraftState({ key: targetKey, values: nextOverrides });
    runSimulation(nextOverrides, sc.baseDate.slice(0, 10));
  };

  const beforeState = useMemo(
    () => extractTwinState(baseSnapshot, result?.before),
    [baseSnapshot, result?.before]
  );
  const afterState = useMemo(
    () => extractTwinState(baseSnapshot, result?.after),
    [baseSnapshot, result?.after]
  );

  const getMetricValue = (state, key) => {
    if (key in state.scores) return state.scores[key];
    return state[key] ?? 0;
  };

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <div className="brand">COUNTERFACTUAL SIMULATION LAB</div>
          <h1>What-If Twin Simulator</h1>
        </div>

        <div className="whatif-toolbar">
          {timeline.length > 0 && (
            <label className="inline-select">
              <span>Baseline day:</span>
              <select
                value={effectiveIdx}
                onChange={(e) => {
                  setDraftState(null);
                  setBaseIdx(Number(e.target.value));
                }}
                aria-label="Baseline day"
              >
                {timeline.map((s, idx) => (
                  <option key={s.id || idx} value={idx}>
                    Day {idx + 1} ({formatShortDate(s.date)}) — {s.overallScore}%
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="toggle">
            <button type="button" className={view === 'front' ? 'active' : ''} onClick={() => setView('front')}>
              Front
            </button>
            <button type="button" className={view === 'back' ? 'active' : ''} onClick={() => setView('back')}>
              Back
            </button>
          </div>
          <div className="toggle">
            <button type="button" className={mode === 'internal' ? 'active' : ''} onClick={() => setMode('internal')}>
              Internal
            </button>
            <button type="button" className={mode === 'external' ? 'active' : ''} onClick={() => setMode('external')}>
              External
            </button>
          </div>
        </div>
      </div>

      <div className="whatif">
        {/* CONTROLS */}
        <aside className="panel left-panel">
          <div className="panel-title">
            <span>Scenario controls</span>
            <span className="status-pill preview">{simRunning ? 'Computing...' : 'Live'}</span>
          </div>

          <div className="preset-row">
            {SIM_PRESETS.map((p) => (
              <button key={p.label} type="button" className="preset-chip" onClick={() => applyPreset(p)}>
                <Sparkles size={11} /> {p.label}
              </button>
            ))}
          </div>

          <label className="scenario-name-field">
            <span>Scenario label</span>
            <input
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder="Name this scenario..."
            />
          </label>

          <div className="form-grid">
            {SIM_CONTROLS.map(([key, label, min, max, step, unit]) => (
              <label className="range-row" key={key}>
                <span>{label}</span>
                <input
                  aria-label={label}
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={overrides[key] ?? min}
                  onChange={(e) => setField(key, e.target.value)}
                />
                <output>
                  {overrides[key]}
                  {unit}
                </output>
              </label>
            ))}
          </div>

          <div className="whatif-actions">
            <button
              type="button"
              className="primary full-btn"
              onClick={() => runSimulation(overrides, baseDate)}
            >
              <Play size={13} /> Run simulation
            </button>
            <div className="two-col-btns">
              <button type="button" className="secondary" onClick={handleReset}>
                <RotateCcw size={13} /> Reset
              </button>
              <button type="button" className="secondary" onClick={handleSaveScenario} disabled={saving}>
                <Save size={13} /> Save
              </button>
            </div>
            <button type="button" className="accent-outline full-btn" onClick={handleApplyToDay} disabled={saving}>
              <Check size={13} /> Commit to {formatShortDate(baseDate)} log
            </button>
          </div>
        </aside>

        {/* ACTUAL VS SIMULATED TWINS */}
        <section className="compare">
          <div className="panel compare-pane">
            <div className="compare-head">
              <span className="panel-title">Actual · {formatShortDate(baseDate)}</span>
              <strong style={{ color: colorFor(beforeState.overallScore) }}>
                {Math.round(beforeState.overallScore)}%
              </strong>
            </div>
            <BodyTwin
              scores={beforeState.scores}
              mode={mode}
              view={view}
              selected={selectedSys}
              onSelect={setSelectedSys}
              restingHr={beforeState.restingHr}
              hrv={beforeState.hrv}
              postureRisk={beforeState.postureRisk}
              energy={beforeState.energyLevel}
              showPins={false}
            />
          </div>

          <div className="panel compare-pane simulated">
            <div className="compare-head">
              <span className="panel-title">Simulated Twin</span>
              <strong style={{ color: colorFor(afterState.overallScore) }}>
                {Math.round(afterState.overallScore)}%
              </strong>
            </div>
            <BodyTwin
              scores={afterState.scores}
              mode={mode}
              view={view}
              selected={selectedSys}
              onSelect={setSelectedSys}
              restingHr={afterState.restingHr}
              hrv={afterState.hrv}
              postureRisk={afterState.postureRisk}
              energy={afterState.energyLevel}
              showPins={false}
            />
          </div>
        </section>

        {/* PERCENTAGE DELTAS */}
        <aside className="panel right-panel">
          <div className="panel-title">
            <span>Percentage shifts</span>
            <span className="tier-badge optimal">{SYSTEM_META[selectedSys]?.short}</span>
          </div>

          <div className="delta-list">
            {DELTA_ROWS.map((row) => {
              const beforeVal = Math.round(getMetricValue(beforeState, row.key));
              const afterVal = Math.round(getMetricValue(afterState, row.key));
              const diff = afterVal - beforeVal;
              const good = row.invert ? diff < 0 : diff > 0;
              const bad = row.invert ? diff > 0 : diff < 0;
              const isSystem = row.key in SYSTEM_META;
              return (
                <div
                  key={row.key}
                  className={`delta ${isSystem ? 'clickable' : ''} ${selectedSys === row.key ? 'active' : ''}`}
                  onClick={() => isSystem && setSelectedSys(row.key)}
                >
                  <div>
                    <span className="delta-name">{row.label}</span>
                    <small className="delta-sub">
                      {beforeVal}
                      {row.unit} → {afterVal}
                      {row.unit}
                    </small>
                  </div>
                  <strong className={diff === 0 ? 'flat' : good ? 'up' : bad ? 'down' : 'flat'}>
                    {diff > 0 ? `+${diff}${row.unit}` : `${diff}${row.unit}`}
                  </strong>
                </div>
              );
            })}
          </div>

          <p className="sim-narrative">
            {result?.narrative || 'Adjust lifestyle sliders to compare actual vs simulated body percentages.'}
          </p>
        </aside>
      </div>

      {/* SAVED SCENARIOS LIBRARY */}
      <section className="panel saved-scenarios-panel">
        <div className="panel-title">
          <span>Saved scenarios ({savedScenarios.length})</span>
        </div>

        {!savedScenarios.length ? (
          <p className="muted-note">
            No saved scenarios yet. Tune the sliders above and click &ldquo;Save&rdquo; to store a
            reusable counterfactual scenario.
          </p>
        ) : (
          <div className="saved-grid">
            {savedScenarios.map((sc) => {
              const overallDelta = sc.resultJson?.deltas?.overallScore ?? 0;
              return (
                <article key={sc.id} className="saved-card">
                  <div className="saved-card-top">
                    <strong>{sc.name}</strong>
                    <span className={`delta-pill ${overallDelta >= 0 ? 'up' : 'down'}`}>
                      {overallDelta > 0 ? `+${overallDelta}%` : `${overallDelta}%`} Overall
                    </span>
                  </div>
                  <p className="saved-meta">
                    Base: {formatShortDate(sc.baseDate)} · {sc.resultJson?.narrative}
                  </p>
                  <div className="saved-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => loadSavedScenario(sc)}
                    >
                      Load into simulator
                    </button>
                    <button
                      type="button"
                      className="danger-icon"
                      aria-label={`Delete ${sc.name}`}
                      onClick={() => deleteScenario(sc.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
