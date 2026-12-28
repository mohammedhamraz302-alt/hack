import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, GitBranch, Zap } from 'lucide-react';
import { SYSTEM_META, colorFor } from '../components/BodyTwin/twinMeta.js';
import { useStore } from '../store.js';
import { extractTwinState, formatShortDate } from '../utils/twinHelpers.js';

const DRIVERS = [
  { id: 'sleep', label: 'Sleep & Bedtime', systems: ['nervous', 'cardio', 'muscular', 'respiratory', 'digestive'], y: 70 },
  { id: 'stress', label: 'Stress & Mood', systems: ['cardio', 'respiratory', 'nervous'], y: 155 },
  { id: 'sitting', label: 'Sitting & Posture', systems: ['skeletal', 'muscular'], y: 240 },
  { id: 'activity', label: 'Steps & Workout', systems: ['cardio', 'muscular', 'skeletal', 'respiratory'], y: 325 },
  { id: 'nutrition', label: 'Protein, Water & Diet', systems: ['muscular', 'digestive', 'cardio'], y: 410 },
  { id: 'digital', label: 'Screen & Caffeine', systems: ['nervous'], y: 495 }
];

const SYSTEM_NODES = [
  { id: 'nervous', y: 70 },
  { id: 'cardio', y: 155 },
  { id: 'respiratory', y: 240 },
  { id: 'skeletal', y: 325 },
  { id: 'muscular', y: 410 },
  { id: 'digestive', y: 495 }
];

export default function CauseEffectPage() {
  const navigate = useNavigate();
  const { timeline, snapshot, selectedDayIndex, setTwinSelected, setSelectedDayIndex } = useStore();
  const [dayIdx, setDayIdx] = useState(() =>
    selectedDayIndex !== null ? selectedDayIndex : Math.max(0, timeline.length - 1)
  );
  const [focusNode, setFocusNode] = useState({ kind: 'system', id: 'cardio' });

  const activeSnap = timeline[dayIdx] || snapshot;
  const state = useMemo(() => extractTwinState(activeSnap), [activeSnap]);
  const log = activeSnap?.log || {};

  const crashIdx = useMemo(() => {
    if (!timeline.length) return -1;
    let minI = 0;
    timeline.forEach((s, i) => {
      if (s.overallScore < timeline[minI].overallScore) minI = i;
    });
    return minI;
  }, [timeline]);

  const driverSub = (id) => {
    if (id === 'sleep') return `${log.sleepHrs ?? 7.5}h · Q${log.sleepQuality ?? 8}/10`;
    if (id === 'stress') return `Stress ${log.stress ?? 3}/10`;
    if (id === 'sitting') return `${log.sitHrs ?? 5}h seated`;
    if (id === 'activity') return `${log.steps ?? 9000} steps · ${log.workoutMin ?? 45}m`;
    if (id === 'nutrition') return `${log.proteinG ?? 125}g prot · ${log.waterL ?? 2.5}L`;
    return `${log.screenHrs ?? 5}h screen · ${log.caffeineMg ?? 150}mg`;
  };

  // Determine whether an edge has an active fired rule for that target system
  const edgeImpact = (driver, sysId) => {
    const reasons = state.reasons?.[sysId] || [];
    const ruleMap = {
      sleep: ['R1', 'R2', 'R5', 'R8', 'R11', 'R14', 'R15', 'RIPPLE_SLEEP_STRESS'],
      stress: ['R6', 'R14', 'RIPPLE_SLEEP_STRESS'],
      sitting: ['R12', 'RIPPLE_SEDENTARY'],
      activity: ['R7', 'R10', 'R11', 'R13', 'R14', 'RIPPLE_SEDENTARY'],
      nutrition: ['R9', 'R10', 'R11', 'R15'],
      digital: ['R3', 'R4']
    };
    const matching = reasons.filter((r) => (ruleMap[driver.id] || []).includes(r.ruleId));
    if (!matching.length) return null;
    return matching.reduce((sum, r) => sum + r.impact, 0);
  };

  const focusReasons = useMemo(() => {
    if (focusNode.kind === 'system') {
      return state.reasons?.[focusNode.id] || [];
    }
    const driver = DRIVERS.find((d) => d.id === focusNode.id);
    if (!driver) return [];
    const all = [];
    driver.systems.forEach((sys) => {
      (state.reasons?.[sys] || []).forEach((r) => {
        all.push({ ...r, system: sys });
      });
    });
    return all;
  }, [focusNode, state.reasons]);

  const jumpToTwin = (sysId) => {
    setTwinSelected(sysId);
    if (timeline[dayIdx]) setSelectedDayIndex(dayIdx);
    navigate('/');
  };

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <div className="brand">CAUSAL PHYSIOLOGY GRAPH</div>
          <h1>Cause &amp; Effect Ripple Map</h1>
        </div>

        <div className="cause-controls">
          {crashIdx >= 0 && (
            <button
              type="button"
              className="secondary"
              onClick={() => setDayIdx(crashIdx)}
            >
              <Zap size={13} /> Inspect lowest day (Day {crashIdx + 1})
            </button>
          )}
          {timeline.length > 0 && (
            <label className="inline-select">
              <span>Inspect day:</span>
              <select
                value={dayIdx}
                onChange={(e) => setDayIdx(Number(e.target.value))}
                aria-label="Select day for cause-effect graph"
              >
                {timeline.map((s, idx) => (
                  <option key={s.id || idx} value={idx}>
                    Day {idx + 1} ({formatShortDate(s.date)}) — {s.overallScore}%
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {state.chains.length > 0 && (
        <div className="panel chain-banner">
          <GitBranch size={15} color="#F04454" />
          <strong>Cross-system ripple chains active on {formatShortDate(activeSnap?.date)}:</strong>
          {state.chains.map((c) => (
            <span key={c} className="chain-badge">
              {c}
            </span>
          ))}
        </div>
      )}

      <div className="cause-layout">
        <section className="panel cause-graph-panel">
          <svg viewBox="0 0 920 560" className="cause-svg" role="img" aria-label="Interactive physiological cause and effect network">
            <defs>
              <filter id="causeGlow">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Column Titles */}
            <text x="115" y="28" textAnchor="middle" fill="#8C99AC" fontSize="11" letterSpacing="2">LIFESTYLE DRIVERS</text>
            <text x="460" y="28" textAnchor="middle" fill="#8C99AC" fontSize="11" letterSpacing="2">BODY SYSTEMS (%)</text>
            <text x="795" y="28" textAnchor="middle" fill="#8C99AC" fontSize="11" letterSpacing="2">SYSTEMIC OUTCOMES</text>

            {/* Driver -> System Edges */}
            {DRIVERS.map((drv) =>
              drv.systems.map((sysId) => {
                const sysNode = SYSTEM_NODES.find((s) => s.id === sysId);
                const impact = edgeImpact(drv, sysId);
                const isSelected =
                  (focusNode.kind === 'driver' && focusNode.id === drv.id) ||
                  (focusNode.kind === 'system' && focusNode.id === sysId);
                const stroke =
                  impact === null
                    ? '#2A3447'
                    : impact < 0
                      ? '#F04454'
                      : '#3CE6B5';
                return (
                  <g key={`${drv.id}-${sysId}`}>
                    <path
                      d={`M 215 ${drv.y} C 310 ${drv.y}, 310 ${sysNode.y}, 376 ${sysNode.y}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={impact !== null ? 2.6 : isSelected ? 2 : 1.1}
                      strokeOpacity={impact !== null ? 0.9 : isSelected ? 0.65 : 0.25}
                      strokeDasharray={impact !== null ? '6 4' : undefined}
                      className={impact !== null ? 'cause-flow-edge' : ''}
                    />
                  </g>
                );
              })
            )}

            {/* Cross-system ripple arcs */}
            {state.chains.includes('sleep>nervous>cardio') && (
              <path
                d="M 544 70 C 595 90, 595 135, 544 155"
                fill="none"
                stroke="#F04454"
                strokeWidth="3"
                filter="url(#causeGlow)"
                className="cause-flow-edge"
              />
            )}
            {state.chains.includes('sedentary>skeletal>muscular') && (
              <path
                d="M 544 325 C 595 345, 595 390, 544 410"
                fill="none"
                stroke="#E0A948"
                strokeWidth="3"
                filter="url(#causeGlow)"
                className="cause-flow-edge"
              />
            )}

            {/* System -> Outcome Edges */}
            {SYSTEM_NODES.map((sysNode) => {
              const score = state.scores[sysNode.id] ?? 0;
              const clr = colorFor(score);
              return (
                <path
                  key={`out-${sysNode.id}`}
                  d={`M 544 ${sysNode.y} C 640 ${sysNode.y}, 640 240, 710 240`}
                  fill="none"
                  stroke={clr}
                  strokeWidth={focusNode.id === sysNode.id ? 2.5 : 1.3}
                  strokeOpacity={focusNode.id === sysNode.id ? 0.95 : 0.32}
                />
              );
            })}

            {/* Column 1: Lifestyle Driver Nodes */}
            {DRIVERS.map((drv) => {
              const active = focusNode.kind === 'driver' && focusNode.id === drv.id;
              return (
                <g
                  key={drv.id}
                  transform={`translate(20, ${drv.y - 24})`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setFocusNode({ kind: 'driver', id: drv.id })}
                >
                  <rect
                    width="195"
                    height="48"
                    rx="6"
                    fill={active ? '#19263F' : '#0E1525'}
                    stroke={active ? '#E0A948' : '#2B3852'}
                    strokeWidth={active ? 1.8 : 1.1}
                  />
                  <text x="14" y="20" fill="#ECE9DF" fontSize="12" fontWeight="600">{drv.label}</text>
                  <text x="14" y="37" fill="#8C99AC" fontSize="10.5">{driverSub(drv.id)}</text>
                </g>
              );
            })}

            {/* Column 2: System Nodes with Percentages */}
            {SYSTEM_NODES.map((node) => {
              const score = Math.round(state.scores[node.id] ?? 0);
              const clr = colorFor(score);
              const active = focusNode.kind === 'system' && focusNode.id === node.id;
              return (
                <g
                  key={node.id}
                  transform={`translate(376, ${node.y - 24})`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setFocusNode({ kind: 'system', id: node.id })}
                >
                  <rect
                    width="168"
                    height="48"
                    rx="6"
                    fill={active ? '#18243A' : '#0E1525'}
                    stroke={clr}
                    strokeWidth={active ? 2.2 : 1.2}
                  />
                  <text x="14" y="21" fill="#ECE9DF" fontSize="12" fontWeight="600">
                    {SYSTEM_META[node.id].short}
                  </text>
                  <text x="14" y="37" fill="#8C99AC" fontSize="10">
                    Weight {SYSTEM_META[node.id].weight}%
                  </text>
                  <text x="154" y="30" textAnchor="end" fill={clr} fontSize="16" fontWeight="700">
                    {score}%
                  </text>
                </g>
              );
            })}

            {/* Column 3: Outcomes */}
            {[
              { label: 'Overall Score', val: `${Math.round(state.overallScore)}%`, clr: colorFor(state.overallScore), y: 150 },
              { label: 'Recovery Rate', val: `${Math.round(state.recoveryPct)}%`, clr: colorFor(state.recoveryPct), y: 240 },
              { label: 'Energy Level', val: `${Math.round(state.energyLevel)}%`, clr: colorFor(state.energyLevel), y: 330 },
              { label: 'Posture Risk', val: `${Math.round(state.postureRisk)}%`, clr: colorFor(100 - state.postureRisk), y: 420 }
            ].map((out) => (
              <g key={out.label} transform={`translate(710, ${out.y - 28})`}>
                <rect width="175" height="56" rx="6" fill="#0E1525" stroke={out.clr} strokeOpacity="0.65" />
                <text x="14" y="22" fill="#8C99AC" fontSize="10.5">{out.label}</text>
                <text x="14" y="43" fill={out.clr} fontSize="18" fontWeight="700">{out.val}</text>
              </g>
            ))}
          </svg>
        </section>

        {/* NODE INSPECTOR */}
        <aside className="panel cause-inspector">
          <div className="panel-title">
            <span>
              {focusNode.kind === 'system'
                ? SYSTEM_META[focusNode.id].name
                : DRIVERS.find((d) => d.id === focusNode.id)?.label}
            </span>
          </div>

          {focusNode.kind === 'system' && (
            <div className="cause-score-box">
              <strong style={{ color: colorFor(state.scores[focusNode.id]) }}>
                {Math.round(state.scores[focusNode.id])}%
              </strong>
              <span>{SYSTEM_META[focusNode.id].description}</span>
            </div>
          )}

          <div className="subhead">Active causal rules</div>
          {focusReasons.length ? (
            focusReasons.map((r, i) => (
              <div key={`${r.ruleId}-${i}`} className={`reason ${r.severity}`}>
                <div className="reason-head">
                  <span>{r.system ? `${r.system.toUpperCase()} · ${r.ruleId}` : r.ruleId}</span>
                  <strong className={r.impact >= 0 ? 'pos' : 'neg'}>
                    {r.impact >= 0 ? `+${r.impact}%` : `${r.impact}%`}
                  </strong>
                </div>
                <div>{r.text}</div>
              </div>
            ))
          ) : (
            <div className="reason low">
              No negative or bonus rules fired for this node on {formatShortDate(activeSnap?.date)}.
            </div>
          )}

          <div className="cause-actions">
            {focusNode.kind === 'system' && (
              <button
                type="button"
                className="primary full-btn"
                onClick={() => jumpToTwin(focusNode.id)}
              >
                Inspect {SYSTEM_META[focusNode.id].short} on Twin <ArrowRight size={14} />
              </button>
            )}
            <button
              type="button"
              className="secondary full-btn"
              onClick={() => navigate('/whatif')}
            >
              Simulate changes in What-If
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
