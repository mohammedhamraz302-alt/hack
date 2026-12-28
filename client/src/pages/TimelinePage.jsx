import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Calendar, Flame, Footprints, Moon } from 'lucide-react';
import { SYSTEM_META, SYSTEM_ORDER, colorFor, statusFor } from '../components/BodyTwin/twinMeta.js';
import { useStore } from '../store.js';
import { formatShortDate } from '../utils/twinHelpers.js';

export default function TimelinePage() {
  const navigate = useNavigate();
  const { timeline, selectedDayIndex, setSelectedDayIndex, resetDemo } = useStore();
  const [filter, setFilter] = useState('all');
  const [inspectedIdx, setInspectedIdx] = useState(
    selectedDayIndex !== null ? selectedDayIndex : Math.max(0, timeline.length - 1)
  );

  const stats = useMemo(() => {
    if (!timeline.length) return { avgOverall: 0, avgRecovery: 0, best: 0, rippleCount: 0 };
    const avgOverall = Math.round(
      timeline.reduce((sum, s) => sum + s.overallScore, 0) / timeline.length
    );
    const avgRecovery = Math.round(
      timeline.reduce((sum, s) => sum + s.recoveryPct, 0) / timeline.length
    );
    const best = Math.max(...timeline.map((s) => s.overallScore));
    const rippleCount = timeline.filter((s) => (s.chainsJson || []).length > 0).length;
    return { avgOverall, avgRecovery, best, rippleCount };
  }, [timeline]);

  const filtered = useMemo(() => {
    return timeline
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (filter === 'optimal') return item.overallScore >= 80;
        if (filter === 'alert') return item.overallScore < 65;
        if (filter === 'ripples') return (item.chainsJson || []).length > 0;
        return true;
      });
  }, [timeline, filter]);

  const inspected = timeline[inspectedIdx] || timeline[timeline.length - 1];

  const openOnTwin = (idx) => {
    setSelectedDayIndex(idx);
    navigate('/');
  };

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <div className="brand">14-DAY PHYSIOLOGY ARCHIVE</div>
          <h1>Daily Twin Progression</h1>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter timeline days">
          {[
            ['all', `All (${timeline.length})`],
            ['optimal', 'Optimal 80%+'],
            ['alert', 'Strain <65%'],
            ['ripples', `Ripples (${stats.rippleCount})`]
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={filter === id ? 'active' : ''}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className="kpi-strip">
        <div className="panel kpi-card">
          <span>14-day Average</span>
          <strong style={{ color: colorFor(stats.avgOverall) }}>{stats.avgOverall}%</strong>
        </div>
        <div className="panel kpi-card">
          <span>Avg Recovery</span>
          <strong style={{ color: colorFor(stats.avgRecovery) }}>{stats.avgRecovery}%</strong>
        </div>
        <div className="panel kpi-card">
          <span>Peak Score</span>
          <strong style={{ color: colorFor(stats.best) }}>{stats.best}%</strong>
        </div>
        <div className="panel kpi-card">
          <span>Ripple Days</span>
          <strong style={{ color: stats.rippleCount ? '#F04454' : '#3CE6B5' }}>
            {stats.rippleCount}
          </strong>
        </div>
      </section>

      {!timeline.length ? (
        <section className="panel empty-state">
          <p>No timeline snapshots recorded yet.</p>
          <button type="button" className="primary" onClick={resetDemo}>
            Load 14-day demo story
          </button>
        </section>
      ) : (
        <div className="timeline-layout">
          <div className="timeline-cards">
            {filtered.map(({ item, idx }) => {
              const tier = statusFor(item.overallScore);
              const active = idx === inspectedIdx;
              const chains = item.chainsJson || [];
              return (
                <article
                  className={`story-card ${active ? 'selected' : ''}`}
                  key={item.id || idx}
                >
                  <button type="button" onClick={() => setInspectedIdx(idx)}>
                    <div className="story-top">
                      <span className="story-day">
                        <Calendar size={12} /> Day {idx + 1} · {formatShortDate(item.date)}
                      </span>
                      <span className={`tier-badge ${tier.tier}`}>{item.overallScore}%</span>
                    </div>

                    <div className="story-mini-bars">
                      {SYSTEM_ORDER.map((sys) => {
                        const val = item[`${sys}Score`] ?? 0;
                        return (
                          <div key={sys} title={`${SYSTEM_META[sys].short}: ${val}%`}>
                            <span style={{ height: `${Math.max(15, val)}%`, background: colorFor(val) }} />
                          </div>
                        );
                      })}
                    </div>

                    <div className="story-metrics">
                      <span><Moon size={11} /> {item.log?.sleepHrs ?? '-'}h</span>
                      <span><Footprints size={11} /> {item.log?.steps ?? '-'}</span>
                      <span><Flame size={11} /> Stress {item.log?.stress ?? '-'}/10</span>
                    </div>

                    <p className="story-chain">
                      {chains.length ? chains.join(' · ') : 'Homeostasis maintained'}
                    </p>
                  </button>
                </article>
              );
            })}
          </div>

          {inspected && (
            <aside className="panel timeline-inspector">
              <div className="panel-title">
                <span>
                  Day {inspectedIdx + 1} · {formatShortDate(inspected.date)}
                </span>
                <span className="tier-badge optimal">
                  Recovery {inspected.recoveryPct}%
                </span>
              </div>

              <div className="inspector-hero">
                <strong style={{ color: colorFor(inspected.overallScore) }}>
                  {inspected.overallScore}%
                </strong>
                <span>Overall Digital Twin Score</span>
              </div>

              <div className="inspector-bars">
                {SYSTEM_ORDER.map((sys) => {
                  const score = inspected[`${sys}Score`] ?? 0;
                  return (
                    <div key={sys} className="inspector-bar-row">
                      <span>{SYSTEM_META[sys].short}</span>
                      <div className="sys-bar-track">
                        <div
                          className="sys-bar-fill"
                          style={{ width: `${score}%`, background: colorFor(score) }}
                        />
                      </div>
                      <strong style={{ color: colorFor(score) }}>{score}%</strong>
                    </div>
                  );
                })}
              </div>

              <div className="inspector-vitals">
                <div>
                  <span>Energy</span>
                  <strong>{inspected.energyLevel}%</strong>
                </div>
                <div>
                  <span>Posture Risk</span>
                  <strong>{inspected.postureRisk}%</strong>
                </div>
                <div>
                  <span>Resting HR</span>
                  <strong>{inspected.log?.restingHr ?? 68} bpm</strong>
                </div>
                <div>
                  <span>HRV</span>
                  <strong>{inspected.log?.hrv ?? 72} ms</strong>
                </div>
              </div>

              <button
                type="button"
                className="primary full-btn"
                onClick={() => openOnTwin(inspectedIdx)}
              >
                Inspect Day {inspectedIdx + 1} on Live Twin <ArrowUpRight size={14} />
              </button>
            </aside>
          )}
        </div>
      )}
    </main>
  );
}
