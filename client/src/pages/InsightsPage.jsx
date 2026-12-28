import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, Sparkles, TrendingUp, Trophy } from 'lucide-react';
import { SYSTEM_META, colorFor } from '../components/BodyTwin/twinMeta.js';
import { useStore } from '../store.js';

const TYPE_META = {
  WARNING: { label: 'Warning', icon: AlertTriangle },
  CORRELATION: { label: 'Pattern', icon: Sparkles },
  TREND: { label: 'Trend', icon: TrendingUp },
  WIN: { label: 'Win', icon: Trophy }
};

export default function InsightsPage() {
  const navigate = useNavigate();
  const { insights, timeline, setTwinSelected } = useStore();
  const [filter, setFilter] = useState('ALL');

  const kpis = useMemo(() => {
    if (!timeline.length) return { avgOverall: 0, avgRecovery: 0, optimalPct: 0, avgSleep: 0 };
    const avgOverall = Math.round(timeline.reduce((s, d) => s + d.overallScore, 0) / timeline.length);
    const avgRecovery = Math.round(timeline.reduce((s, d) => s + d.recoveryPct, 0) / timeline.length);
    const optimalDays = timeline.filter((d) => d.overallScore >= 80).length;
    const optimalPct = Math.round((optimalDays / timeline.length) * 100);
    const avgSleep = (
      timeline.reduce((s, d) => s + Number(d.log?.sleepHrs || 0), 0) / timeline.length
    ).toFixed(1);
    return { avgOverall, avgRecovery, optimalPct, avgSleep };
  }, [timeline]);

  const visible = useMemo(() => {
    if (filter === 'ALL') return insights;
    return insights.filter((item) => item.type === filter);
  }, [insights, filter]);

  const inspectSystem = (sysId) => {
    setTwinSelected(sysId);
    navigate('/');
  };

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <div className="brand">COMPUTED PATTERN ENGINE</div>
          <h1>Physiology Insights</h1>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter insights">
          {['ALL', 'WARNING', 'CORRELATION', 'TREND', 'WIN'].map((type) => (
            <button
              key={type}
              type="button"
              className={filter === type ? 'active' : ''}
              onClick={() => setFilter(type)}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <section className="kpi-strip">
        <div className="panel kpi-card">
          <span>Average Twin Score</span>
          <strong style={{ color: colorFor(kpis.avgOverall) }}>{kpis.avgOverall}%</strong>
        </div>
        <div className="panel kpi-card">
          <span>Average Recovery</span>
          <strong style={{ color: colorFor(kpis.avgRecovery) }}>{kpis.avgRecovery}%</strong>
        </div>
        <div className="panel kpi-card">
          <span>Optimal Days Rate</span>
          <strong style={{ color: colorFor(kpis.optimalPct) }}>{kpis.optimalPct}%</strong>
        </div>
        <div className="panel kpi-card">
          <span>Average Sleep</span>
          <strong>{kpis.avgSleep}h</strong>
        </div>
      </section>

      <div className="insights">
        {visible.length === 0 ? (
          <article className="panel empty-state">
            <p>No insights match the selected filter yet.</p>
          </article>
        ) : (
          visible.map((item, i) => {
            const meta = TYPE_META[item.type] || TYPE_META.TREND;
            const Icon = meta.icon;
            const systems = Array.isArray(item.relatedSystems) ? item.relatedSystems : [];
            return (
              <article className={`insight ${item.type}`} key={item.id || i}>
                <div className="insight-top">
                  <span className="insight-type">
                    <Icon size={14} /> {item.type}
                  </span>
                  <span className={`tier-badge ${item.severity === 'high' ? 'critical' : item.severity === 'med' ? 'watch' : 'optimal'}`}>
                    {item.severity || 'low'} impact
                  </span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                <div className="insight-actions">
                  <div className="insight-systems">
                    {systems.map((sys) => (
                      <button
                        key={sys}
                        type="button"
                        className="sys-pill-btn"
                        onClick={() => inspectSystem(sys)}
                      >
                        {SYSTEM_META[sys]?.short || sys} <ArrowUpRight size={12} />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => navigate('/whatif')}
                  >
                    Simulate fix in What-If
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
