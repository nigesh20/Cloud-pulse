import { useState } from 'react';
import { Server, UserPlus, AlertTriangle, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Antigravity from '../components/Antigravity';

export function Register({ onSwitchToLogin, theme, onToggleTheme }) {
  const { register, authLoading } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState([]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors([]);

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
    } catch (err) {
      setError(err.message || 'Unable to create account.');
      setFieldErrors(Array.isArray(err.errors) ? err.errors : []);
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
        <section className="auth-card" aria-label="Create CloudPulse account">
          <div className="auth-card__header">
            <div className="brand__logo">
              <Server size={20} />
            </div>
            <div>
              <h1 className="brand__name">Create Account</h1>
              <p className="brand__subtitle">Start tracking your GPU &amp; cloud burn rate</p>
            </div>
          </div>

          {error && (
            <div className="alert alert--error" role="alert">
              <AlertTriangle size={16} />
              <div>
                <span>{error}</span>
                {fieldErrors.length > 0 && (
                  <ul className="alert__list">
                    {fieldErrors.map((fe, idx) => (
                      <li key={`${fe.field}-${idx}`}>{fe.message}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form__field">
              <label htmlFor="register-name">Full Name</label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="Alex Rivera"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={authLoading}
              />
            </div>

            <div className="form__field">
              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={authLoading}
              />
            </div>

            <div className="form__field">
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 6 characters"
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
              <UserPlus size={16} />
              {authLoading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="auth-card__footer">
            Already have an account?{' '}
            <button
              type="button"
              className="auth-link"
              onClick={onSwitchToLogin}
              disabled={authLoading}
            >
              Sign in
            </button>
          </p>
        </section>
      </main>
    </div>
  );
}
