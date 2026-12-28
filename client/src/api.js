import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bodyverse_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) =>
    Promise.reject(
      error.response?.data?.error || {
        code: 'NETWORK_ERROR',
        message: 'Server unavailable'
      }
    )
);

export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (name, email, password) => api.post('/auth/register', { name, email, password }),
  me: () => api.get('/auth/me')
};

export const twinApi = {
  today: () => api.get('/twin/today'),
  timeline: (days = 14) => api.get(`/twin/timeline?days=${days}`),
  forDate: (date) => api.get(`/twin/${date}`),
  whatif: (body) => api.post('/whatif', body),
  saveLog: (body) => api.post('/logs', body),
  insights: (limit = 20) => api.get(`/insights?limit=${limit}`),
  profile: () => api.get('/profile'),
  updateProfile: (body) => api.put('/profile', body),
  reset: () => api.post('/demo/reset'),
  saved: () => api.get('/whatif/saved'),
  deleteSaved: (id) => api.delete(`/whatif/saved/${id}`)
};

export const wearableApi = {
  status: () => api.get('/wearables/status'),
  sync: (provider, body) => api.post(`/wearables/${provider}/sync`, body),
  syncAppleHealth: (body) => api.post('/wearables/apple-health/sync', body)
};
