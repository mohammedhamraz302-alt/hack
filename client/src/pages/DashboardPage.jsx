import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Brain,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Eye,
  HeartPulse,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Utensils,
  Wind
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import BodyTwin from '../components/BodyTwin/BodyTwin.jsx';
import { SYSTEM_META, SYSTEM_ORDER, colorFor, statusFor } from '../components/BodyTwin/twinMeta.js';
import { useStore } from '../store.js';
import {
  DEFAULT_LOG,
  computeWeightedBreakdown,
  extractLogValues,
  extractTwinState,
  formatShortDate
} from '../utils/twinHelpers.js';

const SYSTEM_ICONS = {
  nervous: Brain,
  cardio: HeartPulse,
  muscular: Dumbbell,
  skeletal: Activity,
  respiratory: Wind,
  digestive: Utensils
};

const PRESETS = [
  {
    id: 'peak',
    label: 'Peak Recovery',
    values: {
      sleepHrs: 8.5,
      sleepQuality: 9,
      bedtime: '22:30',
      steps: 11500,
      sitHrs: 4,
      workoutMin: 55,
      workoutIntensity: 7,
      calories: 2300,
      proteinG: 145,
      waterL: 3,
      caffeineMg: 100,
      alcoholUnits: 0,
      stress: 2,
      mood: 9,
      focusHrs: 5,
      screenHrs: 4
    }
  },
  {
    id: 'burnout',
    label: 'Desk Burnout',
    values: {
      sleepHrs: 4.5,
      sleepQuality: 3,
      bedtime: '01:20',
      steps: 1800,
      sitHrs: 11,
      workoutMin: 0,
      workoutIntensity: 2,
      calories: 2700,
      proteinG: 68,
      waterL: 1.2,
      caffeineMg: 440,
      alcoholUnits: 2.5,
      stress: 8,
      mood: 4,
      focusHrs: 2,
      screenHrs: 10
    }
  },
  {
    id: 'training',
    label: 'Heavy Training',
    values: {
      sleepHrs: 8,
      sleepQuality: 8,
      bedtime: '22:45',
      steps: 13500,
      sitHrs: 4.5,
      workoutMin: 85,
      workoutIntensity: 9,
      calories: 2650,
      proteinG: 165,
      waterL: 3.5,
      caffeineMg: 180,
      alcoholUnits: 0,
      stress: 4,
      mood: 8,
      focusHrs: 4.5,
      screenHrs: 4.5
    }
  }
];

const SLIDER_GROUPS = {
  sleep: [
    ['sleepHrs', 'Sleep duration', 0, 14, 0.5, 'h'],
    ['sleepQuality', 'Sleep quality', 1, 10, 1, '/10'],
    ['stress', 'Stress level', 1, 10, 1, '/10'],
    ['mood', 'Mood score', 1, 10, 1, '/10'],
    ['focusHrs', 'Deep focus', 0, 14, 0.5, 'h'],
    ['screenHrs', 'Screen time', 0, 20, 0.5, 'h'],
    ['caffeineMg', 'Caffeine', 0, 700, 25, 'mg']
  ],
  movement: [
    ['steps', 'Daily steps', 0, 22000, 500, ''],
    ['sitHrs', 'Sitting time', 0, 20, 0.5, 'h'],
    ['workoutMin', 'Workout duration', 0, 180, 5, 'm'],
    ['workoutIntensity', 'Workout intensity', 1, 10, 1, '/10']
  ],
  nutrition: [
    ['calories', 'Calories', 800, 4200, 50, 'kcal'],
    ['proteinG', 'Protein intake', 0, 260, 5, 'g'],
    ['waterL', 'Hydration', 0, 6, 0.2, 'L'],
    ['alcoholUnits', 'Alcohol units', 0, 10, 0.5, 'u']
  ]
};

const CHART_SERIES = [
  { key: 'Overall', label: 'Overall %', color: '#ECE9DF' },
  { key: 'Nervous', label: 'Nervous %', color: '#F04454' },
  { key: 'Cardio', label: 'Cardio %', color: '#E0A948' },
  { key: 'Muscular', label: 'Muscular %', color: '#3CE6B5' },
  { key: 'Skeletal', label: 'Skeletal %', color: '#7F93B8' },
  { key: 'Respiratory', label: 'Respiratory %', color: '#5EC2F2' },
  { key: 'Digestive', label: 'Digestive %', color: '#B48EF0' }
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    snapshot,
    timeline,
    preview,
    saving,
    selectedDayIndex,
    twinView,
    twinMode,
    twinSelected,
    twinIsolate,
    twinShowPins,
    setTwinView,
    setTwinMode,
    setTwinSelected,
    setTwinIsolate,
    setTwinShowPins,
    setSelectedDayIndex,
    clearPreview,
    runPreview,
    saveLog,
    resetDemo
  } = useStore();

  const [inputTab, setInputTab] = useState('all');
  const [draftState, setDraftState] = useState(null); // { key: string, values: object } | null
  const [playing, setPlaying] = useState(false);
  const [visibleSeries, setVisibleSeries] = useState({
    Overall: true,
    Nervous: true,
    Cardio: true,
    Muscular: true,
    Skeletal: true,
    Respiratory: false,
    Digestive: false
  });

  const activeIndex =
    selectedDayIndex !== null && timeline[selectedDayIndex]
      ? selectedDayIndex
      : Math.max(0, timeline.length - 1);

  const activeSnapshot = timeline[activeIndex] || snapshot;
  const activeKey = activeSnapshot?.id || `idx-${activeIndex}`;
  const baseDateStr =
    activeSnapshot?.log?.date?.slice(0, 10) ||
    activeSnapshot?.date?.slice(0, 10) ||
    new Date().toISOString().slice(0, 10);

  const isDirty = draftState !== null && draftState.key === activeKey;
  const values = useMemo(
    () => (isDirty ? draftState.values : extractLogValues(activeSnapshot)),
    [isDirty, draftState, activeSnapshot]
  );

  // Debounced live simulation preview ONLY when user actively changes an input
  useEffect(() => {
    if (!isDirty) return undefined;
    const timer = setTimeout(() => {
      runPreview(baseDateStr, values);
    }, 180);
    return () => clearTimeout(timer);
  }, [values, isDirty, baseDateStr, runPreview]);

  // Timeline autoplay playback
  useEffect(() => {
    if (!playing || timeline.length < 2) return undefined;
    const id = setInterval(() => {
      setSelectedDayIndex((activeIndex + 1) % timeline.length);
    }, 1250);
    return () => clearInterval(id);
  }, [playing, activeIndex, timeline.length, setSelectedDayIndex]);

  const effectivePreview = isDirty ? preview?.after : null;
  const twinState = useMemo(
    () => extractTwinState(activeSnapshot, effectivePreview),
    [activeSnapshot, effectivePreview]
  );

  // Smooth number interpolation for SVG and score ring
  const [animatedScores, setAnimatedScores] = useState(twinState.scores);
  const animatedRef = useRef(twinState.scores);

  useEffect(() => {
    const to = twinState.scores;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frame = requestAnimationFrame(() => {
        animatedRef.current = to;
        setAnimatedScores(to);
      });
      return () => cancelAnimationFrame(frame);
    }
    let frame;
    const start = performance.now();
    const from = { ...animatedRef.current };
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 480);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = {};
      for (const key of SYSTEM_ORDER) {
        next[key] = from[key] + (to[key] - from[key]) * eased;
      }
      animatedRef.current = next;
      setAnimatedScores(next);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [twinState.scores]);

  const selectDay = (idx) => {
    setDraftState(null);
    setSelectedDayIndex(idx);
  };

  const setField = (key, rawVal, isText = false) => {
    setPlaying(false);
    setDraftState({
      key: activeKey,
      values: {
        ...values,
        [key]: isText ? rawVal : Number(rawVal)
      }
    });
  };

  const applyPreset = (preset) => {
    setPlaying(false);
    setDraftState({
      key: activeKey,
      values: { ...values, ...preset.values }
    });
  };

  const resetInputs = () => {
    setDraftState(null);
    clearPreview();
  };

  const handleSaveDay = async () => {
    const payload = {
      ...DEFAULT_LOG,
      ...(activeSnapshot?.log || {}),
      ...values,
      date: baseDateStr
    };
    delete payload.id;
    delete payload.userId;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.restingHr;
    delete payload.hrv;
    const res = await saveLog(payload);
    if (res) {
      setDraftState(null);
    }
  };

  const activeSliders = useMemo(() => {
    if (inputTab === 'all') {
      return [
        ...SLIDER_GROUPS.sleep.slice(0, 4),
        ...SLIDER_GROUPS.movement.slice(0, 3),
        ...SLIDER_GROUPS.nutrition.slice(0, 3)
      ];
    }
    return SLIDER_GROUPS[inputTab] || [];
  }, [inputTab]);

  const selectedScore = animatedScores[twinSelected] ?? twinState.scores[twinSelected] ?? 0;
  const selectedStatus = statusFor(selectedScore);
  const selectedMeta = SYSTEM_META[twinSelected];
  const SelectedIcon = SYSTEM_ICONS[twinSelected] || Brain;
  const selectedReasons = twinState.reasons?.[twinSelected] || [];
  const breakdown = useMemo(() => computeWeightedBreakdown(twinState.scores), [twinState.scores]);

  const chartData = useMemo(
    () =>
      timeline.map((s, idx) => ({
        day: `D${idx + 1}`,
        date: formatShortDate(s.date),
        Overall: s.overallScore,
        Nervous: s.nervousScore,
        Cardio: s.cardioScore,
        Muscular: s.muscularScore,
        Skeletal: s.skeletalScore,
        Respiratory: s.respiratoryScore,
        Digestive: s.digestiveScore
      })),
    [timeline]
  );

  const toggleSeries = (key) => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <main className="page">
      {!timeline.length && (
        <section className="empty-banner panel">
          <div>
            <strong>Welcome to BODYVERSE</strong>
            <p>
              Your twin has no saved daily logs yet. Adjust the sliders on the left and click
              &ldquo;Save day&rdquo;, or load the 14-day demo physiology story.
            </p>
          </div>
          <button type="button" className="primary" onClick={resetDemo}>
            <Sparkles size={14} /> Load 14-day demo story
          </button>
        </section>
      )}

      <div className="dashboard">
        {/* LEFT PANEL: LIFESTYLE INPUT STUDIO */}
        <aside className="panel left-panel">
          <div className="panel-title">
            <span>
              <Sliders size={13} /> Daily inputs
            </span>
            <span className={`status-pill ${isDirty ? 'preview' : 'saved'}`}>
              {isDirty ? 'Live Preview' : `Day ${timeline.length ? activeIndex + 1 : 1}`}
            </span>
          </div>

          <div className="preset-row" aria-label="Quick lifestyle presets">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="preset-chip"
                onClick={() => applyPreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="sub-tabs" role="tablist" aria-label="Input categories">
            {[
              ['all', 'Core'],
              ['sleep', 'Sleep & Mind'],
              ['movement', 'Movement'],
              ['nutrition', 'Nutrition']
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={inputTab === id}
                className={inputTab === id ? 'active' : ''}
                onClick={() => setInputTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="form-grid">
            {(inputTab === 'all' || inputTab === 'sleep') && (
              <label className="range-row bedtime-row">
                <span>Bedtime</span>
                <input
                  aria-label="Bedtime"
                  type="time"
                  value={values.bedtime || '22:45'}
                  onChange={(e) => setField('bedtime', e.target.value, true)}
                />
                <output>{values.bedtime}</output>
              </label>
            )}

            {activeSliders.map(([key, label, min, max, step, unit]) => (
              <label className="range-row" key={key}>
                <span>{label}</span>
                <input
                  aria-label={label}
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={values[key] ?? min}
                  onChange={(e) => setField(key, e.target.value)}
                />
                <output>
                  {values[key]}
                  {unit}
                </output>
              </label>
            ))}
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary"
              onClick={resetInputs}
              disabled={!isDirty || saving}
              title="Discard unsaved slider changes"
            >
              <RotateCcw size={13} /> Reset
            </button>
            <button
              type="button"
              className="primary"
              onClick={handleSaveDay}
              disabled={saving}
            >
              <Save size={13} /> {saving ? 'Saving...' : 'Save day'}
            </button>
          </div>
        </aside>

        {/* CENTER PANEL: REALISTIC ANATOMICAL TWIN STAGE */}
        <section className="panel center-panel">
          <div className="twin-controls-bar">
            <div className="toggle" role="group" aria-label="Body angle">
              <button
                type="button"
                className={twinView === 'front' ? 'active' : ''}
                onClick={() => setTwinView('front')}
              >
                Front
              </button>
              <button
                type="button"
                className={twinView === 'back' ? 'active' : ''}
                onClick={() => setTwinView('back')}
              >
                Back
              </button>
            </div>

            <div className="toggle" role="group" aria-label="Anatomy layer mode">
              <button
                type="button"
                className={twinMode === 'internal' ? 'active' : ''}
                onClick={() => setTwinMode('internal')}
              >
                Internal
              </button>
              <button
                type="button"
                className={twinMode === 'external' ? 'active' : ''}
                onClick={() => setTwinMode('external')}
              >
                External
              </button>
            </div>

            <div className="toggle" role="group" aria-label="Inspection tools">
              <button
                type="button"
                className={twinIsolate ? 'active' : ''}
                onClick={() => setTwinIsolate(!twinIsolate)}
                title="Isolate selected system anatomy"
              >
                <Layers size={12} /> Isolate
              </button>
              <button
                type="button"
                className={twinShowPins ? 'active' : ''}
                onClick={() => setTwinShowPins(!twinShowPins)}
                title="Toggle live percentage callout pins"
              >
                <Eye size={12} /> Pins
              </button>
            </div>
          </div>

          <BodyTwin
            scores={animatedScores}
            view={twinView}
            mode={twinMode}
            selected={twinSelected}
            isolate={twinIsolate}
            showPins={twinShowPins}
            onSelect={setTwinSelected}
            restingHr={twinState.restingHr}
            hrv={twinState.hrv}
            postureRisk={twinState.postureRisk}
            energy={twinState.energyLevel}
          />
        </section>

        {/* RIGHT PANEL: SYSTEM INSPECTOR & PERCENTAGE TELEMETRY */}
        <aside className="panel right-panel">
          <div className="panel-title">
            <span className="sys-heading">
              <SelectedIcon size={15} style={{ color: selectedStatus.color }} />
              {selectedMeta?.name}
            </span>
            <span className={`tier-badge ${selectedStatus.tier}`}>
              {selectedStatus.label} · {selectedMeta?.weight}% wt
            </span>
          </div>

          <div
            className="score-ring"
            style={{
              '--score': Math.max(0, Math.min(100, selectedScore)),
              '--ring': colorFor(selectedScore)
            }}
          >
            <div className="score-ring-inner">
              <strong>{Math.round(selectedScore)}%</strong>
              <span>{selectedMeta?.short}</span>
            </div>
          </div>

          <p className="sys-desc">{selectedMeta?.description}</p>

          {/* All 6 systems percentage breakdown (clickable) */}
          <div className="systems-matrix" role="list" aria-label="All system scores">
            {breakdown.map((item) => {
              const clr = colorFor(item.score);
              const active = twinSelected === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sys-bar-btn ${active ? 'active' : ''}`}
                  onClick={() => setTwinSelected(item.id)}
                >
                  <div className="sys-bar-top">
                    <span>{item.name}</span>
                    <strong style={{ color: clr }}>{item.score}%</strong>
                  </div>
                  <div className="sys-bar-track">
                    <div
                      className="sys-bar-fill"
                      style={{ width: `${item.score}%`, background: clr }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Fired rules & causes */}
          <div className="reasons-block">
            <div className="subhead">Physiological rules fired</div>
            {selectedReasons.length ? (
              selectedReasons.map((r, i) => (
                <div className={`reason ${r.severity}`} key={`${r.ruleId}-${i}`}>
                  <div className="reason-head">
                    <span>{r.ruleId}</span>
                    <strong className={r.impact >= 0 ? 'pos' : 'neg'}>
                      {r.impact >= 0 ? `+${r.impact}%` : `${r.impact}%`}
                    </strong>
                  </div>
                  <div>{r.text}</div>
                </div>
              ))
            ) : (
              <div className="reason low">
                No adverse rule firing for {selectedMeta?.short} today — baseline stability holds.
              </div>
            )}
          </div>

          {twinState.chains.length > 0 && (
            <div className="chain-alert">
              <span>Active ripple chain:</span>
              {twinState.chains.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  className="chain-chip"
                  onClick={() => navigate('/cause')}
                >
                  {ch}
                </button>
              ))}
            </div>
          )}

          {/* Complete Derived Percentages */}
          <div className="metric-grid">
            <div className="metric">
              <strong style={{ color: colorFor(twinState.overallScore) }}>
                {Math.round(twinState.overallScore)}%
              </strong>
              <span>Overall</span>
            </div>
            <div className="metric">
              <strong style={{ color: colorFor(twinState.recoveryPct) }}>
                {Math.round(twinState.recoveryPct)}%
              </strong>
              <span>Recovery</span>
            </div>
            <div className="metric">
              <strong style={{ color: colorFor(twinState.energyLevel) }}>
                {Math.round(twinState.energyLevel)}%
              </strong>
              <span>Energy</span>
            </div>
            <div className="metric">
              <strong style={{ color: colorFor(100 - twinState.postureRisk) }}>
                {Math.round(twinState.postureRisk)}%
              </strong>
              <span>Posture Risk</span>
            </div>
            <div className="metric">
              <strong>{Math.round(twinState.fitnessTrend)}%</strong>
              <span>Fitness Trend</span>
            </div>
            <div className="metric">
              <strong>{Math.round(twinState.restingHr)}</strong>
              <span>BPM / {Math.round(twinState.hrv)}ms</span>
            </div>
          </div>
        </aside>

        {/* BOTTOM GRID: 14-DAY PHYSIOLOGY CHART & INTERACTIVE SCRUBBER */}
        <div className="bottom-grid">
          <section className="panel chart-panel">
            <div className="chart-header">
              <div className="panel-title">
                <span>14-day physiology trends (%)</span>
              </div>
              <div className="series-toggles">
                {CHART_SERIES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    className={`series-chip ${visibleSeries[s.key] ? 'on' : ''}`}
                    style={{ '--series-color': s.color }}
                    onClick={() => toggleSeries(s.key)}
                  >
                    <i />
                    {s.key}
                  </button>
                ))}
              </div>
            </div>

            <div className="chart-box">
              <ResponsiveContainer width="100%" height={176}>
                <AreaChart data={chartData} margin={{ top: 6, right: 10, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="overallGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3CE6B5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#3CE6B5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(124,151,165,0.1)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: '#7f8798', fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#7f8798', fontSize: 10 }} unit="%" />
                  <Tooltip
                    formatter={(val, name) => [`${Math.round(val)}%`, name]}
                    contentStyle={{
                      background: 'rgba(9,14,26,0.96)',
                      border: '1px solid rgba(116,145,157,0.35)',
                      borderRadius: 6,
                      fontSize: 12
                    }}
                  />
                  {CHART_SERIES.map(
                    (s) =>
                      visibleSeries[s.key] && (
                        <Area
                          key={s.key}
                          type="monotone"
                          dataKey={s.key}
                          stroke={s.color}
                          strokeWidth={s.key === 'Overall' ? 2.4 : 1.7}
                          fill={s.key === 'Overall' ? 'url(#overallGrad)' : 'transparent'}
                          dot={false}
                          activeDot={{ r: 4 }}
                        />
                      )
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel timeline-panel">
            <div className="panel-title">
              <span>Timeline scrubber</span>
              <span className="day-badge">
                {timeline.length ? `${activeIndex + 1} / ${timeline.length}` : '0 / 0'}
              </span>
            </div>

            <div className="scrubber-readout">
              <strong style={{ color: colorFor(twinState.overallScore) }}>
                {Math.round(twinState.overallScore)}%
              </strong>
              <div>
                <div className="scrub-date">
                  {activeSnapshot ? formatShortDate(activeSnapshot.date) : 'Today'}
                </div>
                <div className="scrub-sub">
                  {twinState.chains.length
                    ? twinState.chains[0]
                    : twinState.overallScore >= 80
                      ? 'Optimal homeostasis'
                      : 'Moderate physiological strain'}
                </div>
              </div>
            </div>

            <input
              aria-label="Timeline day"
              type="range"
              min="0"
              max={Math.max(0, timeline.length - 1)}
              value={activeIndex}
              disabled={!timeline.length}
              onChange={(e) => {
                setPlaying(false);
                selectDay(Number(e.target.value));
              }}
            />

            <div className="scrubber-controls">
              <button
                type="button"
                className="secondary icon-only"
                aria-label="Previous day"
                disabled={activeIndex <= 0}
                onClick={() => {
                  setPlaying(false);
                  selectDay(Math.max(0, activeIndex - 1));
                }}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className={`secondary play-btn ${playing ? 'active' : ''}`}
                disabled={timeline.length < 2}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? <Pause size={13} /> : <Play size={13} />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                className="secondary icon-only"
                aria-label="Next day"
                disabled={activeIndex >= timeline.length - 1}
                onClick={() => {
                  setPlaying(false);
                  selectDay(Math.min(timeline.length - 1, activeIndex + 1));
                }}
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="secondary"
                disabled={!timeline.length || activeIndex === timeline.length - 1}
                onClick={() => {
                  setPlaying(false);
                  selectDay(timeline.length - 1);
                }}
              >
                Latest
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
