import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export const AUTH_TOKEN_KEY = 'cloudpulse_token';
export const AUTH_USER_KEY = 'cloudpulse_user';

class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (!error.response) {
      return Promise.reject(
        new ApiError(
          'Unable to reach the CloudPulse API server. Please ensure the backend is running.',
          0,
          []
        )
      );
    }

    const { status, data, config } = error.response;
    const isAuthEndpoint = config?.url?.includes('/auth/');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      window.dispatchEvent(new Event('cloudpulse:unauthorized'));
    }

    const message = data?.message || `Request failed with status ${status}`;
    const errors = Array.isArray(data?.errors) ? data.errors : [];
    return Promise.reject(new ApiError(message, status, errors));
  }
);

export const authApi = {
  register(data) {
    return apiClient.post('/auth/register', data);
  },

  login(data) {
    return apiClient.post('/auth/login', data);
  },

  demoLogin() {
    return apiClient.post('/auth/demo');
  },
};

export const instanceApi = {
  getAll(params = {}) {
    const query = {};
    if (params.status && params.status !== 'all') query.status = params.status;
    if (params.region && params.region !== 'all') query.region = params.region;
    if (params.search && params.search.trim()) query.search = params.search.trim();
    if (params.sort) query.sort = params.sort;

    return apiClient.get('/instances', { params: query });
  },

  getSummary() {
    return apiClient.get('/instances/summary');
  },

  create(data) {
    return apiClient.post('/instances', data);
  },

  update(id, data) {
    return apiClient.patch(`/instances/${id}`, data);
  },

  remove(id) {
    return apiClient.delete(`/instances/${id}`);
  },
};

export { ApiError, apiClient };
