import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { Register } from './pages/Register';

function AppRouter() {
  const { isAuthenticated } = useAuth();
  const [authView, setAuthView] = useState('login');
  const [theme, setTheme] = useState(() => localStorage.getItem('cloudpulse-theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cloudpulse-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  if (!isAuthenticated) {
    if (authView === 'register') {
      return (
        <Register
          onSwitchToLogin={() => setAuthView('login')}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    }

    return (
      <Login
        onSwitchToRegister={() => setAuthView('register')}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return <Dashboard theme={theme} onToggleTheme={toggleTheme} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
