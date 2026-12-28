import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Eye, EyeOff, ShieldCheck, Sparkles } from 'lucide-react';
import { useStore } from '../store.js';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('demo@bodyverse.app');
  const [password, setPassword] = useState('demo1234');
  const [name, setName] = useState('Arjun');
  const [showPass, setShowPass] = useState(false);
  const { login, register, loading, error, clearError } = useStore();
  const navigate = useNavigate();

  const submit = async (e) => {
    e?.preventDefault();
    const ok =
      mode === 'login'
        ? await login(email.trim(), password)
        : await register(name.trim(), email.trim(), password);
    if (ok) navigate('/');
  };

  const launchDemo = async () => {
    setEmail('demo@bodyverse.app');
    setPassword('demo1234');
    const ok = await login('demo@bodyverse.app', 'demo1234');
    if (ok) navigate('/');
  };

  const toggleMode = () => {
    clearError();
    setMode((m) => (m === 'login' ? 'register' : 'login'));
  };

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <section className="auth-showcase" aria-hidden="true">
          <div className="auth-badge">
            <Activity size={14} /> PHYSIOLOGICAL DIGITAL TWIN ENGINE
          </div>
          <h2>See how today&apos;s habits ripple across 6 body systems.</h2>
          <p>
            Sleep, sitting posture, hydration, nutrition, stress, and training dynamically recalculate
            organ performance percentages, resting heart rate, HRV, and cross-system ripple chains.
          </p>
          <div className="auth-metrics-preview">
            <div className="preview-chip">
              <strong>6 Systems</strong>
              <span>0–100% live scoring</span>
            </div>
            <div className="preview-chip">
              <strong>15+ Rules</strong>
              <span>Deterministic cause &amp; effect</span>
            </div>
            <div className="preview-chip">
              <strong>14-Day Twin</strong>
              <span>Interactive timeline &amp; What-If</span>
            </div>
          </div>
        </section>

        <section className="auth-card">
          <div className="brand">BODYVERSE // DIGITAL TWIN</div>
          <h1>{mode === 'login' ? 'Enter the dojo.' : 'Create your twin.'}</h1>
          <p>Your lifestyle leaves a measurable physiological signature.</p>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { clearError(); setMode('login'); }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'active' : ''}
              onClick={() => { clearError(); setMode('register'); }}
            >
              Create account
            </button>
          </div>

          <form onSubmit={submit}>
            {mode === 'register' && (
              <label className="field-label">
                <span>Full name</span>
                <input
                  aria-label="Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Arjun"
                  required
                  minLength={2}
                />
              </label>
            )}

            <label className="field-label">
              <span>Email address</span>
              <input
                aria-label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo@bodyverse.app"
                required
              />
            </label>

            <label className="field-label">
              <span>Password</span>
              <div className="password-wrap">
                <input
                  aria-label="Password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPass((v) => !v)}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            <button className="primary full-btn" type="submit" disabled={loading}>
              {loading ? 'Synchronizing...' : mode === 'login' ? 'Sign in to twin' : 'Initialize digital twin'}
            </button>
          </form>

          <button
            type="button"
            className="secondary full-btn demo-btn"
            disabled={loading}
            onClick={launchDemo}
          >
            <Sparkles size={14} /> Try 14-day demo (Arjun)
          </button>

          <div className="auth-footer">
            <span><ShieldCheck size={13} /> Demo: demo@bodyverse.app / demo1234</span>
            <button type="button" className="link-btn" onClick={toggleMode}>
              {mode === 'login' ? 'Need an account?' : 'Back to login'}
            </button>
          </div>

          {error && <div className="toast-Inline-error" role="alert">{error}</div>}
        </section>
      </div>
    </main>
  );
}
