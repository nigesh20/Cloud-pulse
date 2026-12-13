import { useState } from 'react';
import { Server, LogIn, Sparkles, AlertTriangle, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Antigravity from '../components/Antigravity';

export function Login({ onSwitchToRegister, theme, onToggleTheme }) {
  const { login, demoLogin, authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    try {
      await login({ email: email.trim(), password });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.');
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    try {
      await demoLogin();
    } catch (err) {
      setError(err.message || 'Unable to sign in with demo account.');
    }
  };

  return (
    <div className="app-shell auth-shell">
      <div className="antigravity-bg" aria-hidden="true">
        <Antigravity
          count={900}
          magnetRadius={8}
          ringRadius={6}
          particleSize={0.85}
          colors={
            theme === 'dark'
              ? ['#ffffff', '#d4d4d8', '#a1a1aa']
              : ['#09090b', '#3f3f46', '#71717a']
          }
          ambient={0.22}
          opacity={theme === 'dark' ? 0.8 : 0.45}
          lightMode={theme === 'light'}
        />
      </div>

      <div className="auth-topbar">
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <main className="auth-page">
        <section className="auth-card" aria-label="Sign in to CloudPulse">
          <div className="auth-card__header">
            <div className="brand__logo">
              <Server size={20} />
            </div>
            <div>
              <h1 className="brand__name">CloudPulse</h1>
              <p className="brand__subtitle">Sign in to manage your GPU &amp; cloud instances</p>
            </div>
          </div>

          {error && (
            <div className="alert alert--error" role="alert">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form__field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={authLoading}
              />
            </div>

            <div className="form__field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={authLoading}
              />
            </div>

            <button
              type="submit"
              className="btn btn--primary auth-submit"
              disabled={authLoading}
            >
              <LogIn size={16} />
              {authLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="auth-divider">
            <span>or</span>
          </div>

          <button
            type="button"
            className="btn btn--ghost auth-submit"
            onClick={handleDemoLogin}
            disabled={authLoading}
          >
            <Sparkles size={16} />
            One-Click Demo Login
          </button>

          <p className="auth-card__footer">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              className="auth-link"
              onClick={onSwitchToRegister}
              disabled={authLoading}
            >
              Create one
            </button>
          </p>
        </section>
      </main>
    </div>
  );
}
