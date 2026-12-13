import { useState, useEffect } from 'react';
import {
  Plus,
  RefreshCw,
  Server,
  Sun,
  Moon,
  AlertTriangle,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useInstances } from '../hooks/useInstances';
import { StatsBar } from '../components/StatsBar';
import { FilterBar } from '../components/FilterBar';
import { InstanceCard } from '../components/InstanceCard';
import { InstanceForm } from '../components/InstanceForm';
import Antigravity from '../components/Antigravity';

export function Dashboard({ theme: controlledTheme, onToggleTheme }) {
  const { user, logout } = useAuth();
  const {
    instances,
    summary,
    filters,
    loading,
    summaryLoading,
    actionLoadingId,
    error,
    updateFilter,
    resetFilters,
    refreshAll,
    createInstance,
    updateInstance,
    toggleInstanceStatus,
    deleteInstance,
    dismissError,
  } = useInstances();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingInstance, setEditingInstance] = useState(null);
  const [localTheme, setLocalTheme] = useState(() => localStorage.getItem('cloudpulse-theme') || 'dark');
  const theme = controlledTheme || localTheme;

  useEffect(() => {
    if (!controlledTheme) {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('cloudpulse-theme', theme);
    }
  }, [theme, controlledTheme]);

  const toggleTheme = () => {
    if (onToggleTheme) {
      onToggleTheme();
    } else {
      setLocalTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
    }
  };

  const handleOpenCreate = () => {
    setEditingInstance(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (instance) => {
    setEditingInstance(instance);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload, existingId) => {
    if (existingId) {
      await updateInstance(existingId, payload);
    } else {
      await createInstance(payload);
    }
  };

  const hasFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.region !== 'all';

  return (
    <div className="app-shell">
      <div className="antigravity-bg" aria-hidden="true">
        <Antigravity
          count={1200}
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
      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <div className="brand__logo">
              <Server size={20} />
            </div>
            <div>
              <h1 className="brand__name">CloudPulse</h1>
              <p className="brand__subtitle">GPU &amp; Cloud Instance Cost/Quota Tracker</p>
            </div>
          </div>

          <div className="topbar__actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              type="button"
              className="btn btn--ghost"
              onClick={refreshAll}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
              Refresh
            </button>

            <button type="button" className="btn btn--primary" onClick={handleOpenCreate}>
              <Plus size={16} />
              Register Instance
            </button>

            {user && (
              <span className="user-pill" title={user.email}>
                {user.name}
              </span>
            )}

            <button
              type="button"
              className="btn btn--ghost"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {error && (
          <div className="error-banner" role="alert">
            <div className="error-banner__content">
              <AlertTriangle size={18} />
              <span>{error}</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={dismissError}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <StatsBar summary={summary} loading={summaryLoading} />

        <FilterBar
          filters={filters}
          onFilterChange={updateFilter}
          onReset={resetFilters}
        />

        {loading ? (
          <section className="instances-grid" aria-label="Loading instances">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton skeleton--card" />
            ))}
          </section>
        ) : instances.length === 0 ? (
          <section className="empty-state">
            <Server size={36} className="empty-state__icon" />
            <h2 className="empty-state__title">
              {hasFilters ? 'No matching instances found' : 'No compute instances registered'}
            </h2>
            <p className="empty-state__desc">
              {hasFilters
                ? 'Try adjusting your search query, status pill, or region filter.'
                : 'Register your first GPU or CPU instance to start tracking live hourly, daily, and monthly burn rates.'}
            </p>
            {hasFilters ? (
              <button type="button" className="btn btn--ghost" onClick={resetFilters}>
                Clear All Filters
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={handleOpenCreate}>
                <Plus size={16} />
                Register First Instance
              </button>
            )}
          </section>
        ) : (
          <section className="instances-grid" aria-label="Registered Instances">
            {instances.map((instance) => (
              <InstanceCard
                key={instance._id}
                instance={instance}
                isBusy={actionLoadingId === instance._id}
                onToggleStatus={toggleInstanceStatus}
                onEdit={handleOpenEdit}
                onDelete={deleteInstance}
              />
            ))}
          </section>
        )}
      </main>

      <InstanceForm
        isOpen={isFormOpen}
        editingInstance={editingInstance}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
}
