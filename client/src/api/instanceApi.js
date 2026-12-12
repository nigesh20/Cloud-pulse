const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch (_networkErr) {
    throw new ApiError(
      'Unable to reach the CloudPulse API server. Please ensure the backend is running.',
      0,
      []
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.message || `Request failed with status ${response.status}`;
    const errors = Array.isArray(payload?.errors) ? payload.errors : [];
    throw new ApiError(message, response.status, errors);
  }

  return payload;
}

export const instanceApi = {
  getAll(params = {}) {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.region && params.region !== 'all') query.set('region', params.region);
    if (params.search && params.search.trim()) query.set('search', params.search.trim());
    if (params.sort) query.set('sort', params.sort);

    const qs = query.toString();
    return request(`/instances${qs ? `?${qs}` : ''}`);
  },

  getSummary() {
    return request('/instances/summary');
  },

  create(data) {
    return request('/instances', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update(id, data) {
    return request(`/instances/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  remove(id) {
    return request(`/instances/${id}`, {
      method: 'DELETE',
    });
  },
};

export { ApiError };
