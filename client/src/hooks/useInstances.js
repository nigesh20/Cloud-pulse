import { useState, useEffect, useCallback } from 'react';
import { instanceApi } from '../api/instanceApi';

const INITIAL_SUMMARY = {
  totalInstances: 0,
  activeCount: 0,
  stoppedCount: 0,
  activeHourlyRate: 0,
  projectedDailyCost: 0,
  projectedMonthlyCost: 0,
};

export function useInstances() {
  const [instances, setInstances] = useState([]);
  const [summary, setSummary] = useState(INITIAL_SUMMARY);
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    region: 'all',
    sort: 'newest',
  });

  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [error, setError] = useState(null);

  const fetchInstances = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const res = await instanceApi.getAll(activeFilters);
      setInstances(res.data || []);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load instances');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const res = await instanceApi.getSummary();
      setSummary(res.data || INITIAL_SUMMARY);
    } catch (err) {
      setError((prev) => prev || err.message || 'Failed to load cost summary');
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInstances(filters);
    }, 150);
    return () => clearTimeout(timer);
  }, [filters, fetchInstances]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchInstances(filters), fetchSummary()]);
  }, [fetchInstances, fetchSummary, filters]);

  const createInstance = async (payload) => {
    const res = await instanceApi.create(payload);
    await refreshAll();
    return res.data;
  };

  const updateInstance = async (id, payload) => {
    setActionLoadingId(id);
    try {
      const res = await instanceApi.update(id, payload);
      await refreshAll();
      return res.data;
    } finally {
      setActionLoadingId(null);
    }
  };

  const toggleInstanceStatus = async (instance) => {
    const nextStatus = instance.status === 'running' ? 'stopped' : 'running';
    return updateInstance(instance._id, { status: nextStatus });
  };

  const deleteInstance = async (id) => {
    setActionLoadingId(id);
    try {
      await instanceApi.remove(id);
      await refreshAll();
    } catch (err) {
      setError(err.message || 'Failed to delete instance');
      throw err;
    } finally {
      setActionLoadingId(null);
    }
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      status: 'all',
      region: 'all',
      sort: 'newest',
    });
  };

  const dismissError = () => setError(null);

  return {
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
  };
}
