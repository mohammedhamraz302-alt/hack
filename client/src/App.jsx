import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { Menu, RotateCcw, X } from 'lucide-react';
import { colorFor } from './components/BodyTwin/twinMeta.js';
import { useStore } from './store.js';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import TimelinePage from './pages/TimelinePage.jsx';
import WhatIfPage from './pages/WhatIfPage.jsx';
import CauseEffectPage from './pages/CauseEffectPage.jsx';
import InsightsPage from './pages/InsightsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import './App.css';

const NAV_LINKS = [
  { to: '/', label: 'Twin' },
  { to: '/timeline', label: 'Timeline' },
  { to: '/whatif', label: 'What-if' },
  { to: '/cause', label: 'Cause-effect' },
  { to: '/insights', label: 'Insights' },
  { to: '/profile', label: 'Profile' }
];

function Shell() {
  const {
    user,
    snapshot,
    timeline,
    selectedDayIndex,
    preview,
    toast,
    dismissToast,
    loadDemo,
    resetDemo,
    logout
  } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    loadDemo();
  }, [loadDemo]);

  const activeSnap =
    selectedDayIndex !== null && timeline[selectedDayIndex]
      ? timeline[selectedDayIndex]
      : snapshot;
  const headerScore = Math.round(
    preview?.after?.derived?.overallScore ?? activeSnap?.overallScore ?? 85
  );

  return (
    <div className="app">
      <header className="nav">
        <NavLink to="/" className="brand-link" onClick={() => setMenuOpen(false)}>
          <span className="brand">BODYVERSE</span>
        </NavLink>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Primary">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-right">
          <div className="nav-score-pill" title="Overall Digital Twin Score">
            <span>Twin</span>
            <strong style={{ color: colorFor(headerScore) }}>{headerScore}%</strong>
          </div>

          <button
            type="button"
            className="nav-icon-btn"
            title="Reset 14-day demo story"
            aria-label="Reset 14-day demo story"
            onClick={resetDemo}
          >
            <RotateCcw size={14} />
          </button>

          <button
            type="button"
            className="avatar"
            title={`Signed in as ${user?.name || 'User'} — click to sign out`}
            onClick={logout}
          >
            {(user?.name || 'A').slice(0, 1).toUpperCase()}
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/timeline" element={<TimelinePage />} />
        <Route path="/whatif" element={<WhatIfPage />} />
        <Route path="/cause" element={<CauseEffectPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {toast && (
        <div
          className={`app-toast ${toast.type}`}
          role="status"
          onClick={dismissToast}
        >
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss notification">
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const token = useStore((s) => s.token);
  return token ? (
    <Shell />
  ) : (
    <Routes>
      <Route path="*" element={<AuthPage />} />
    </Routes>
  );
}
