import axios from 'axios';

// const api = axios.create({
//   baseURL: import.meta.env.VITE_API_URL || '/api',
//   withCredentials: true,
//   timeout: 15000,
// });

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.startsWith('/auth/')) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export function getErrorMessage(err) {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === 'ECONNABORTED') return 'The server took too long to respond. Try again.';
  if (err.request) return 'Cannot reach the server. Check your connection and try again.';
  return err.message || 'Something went wrong.';
}

export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const menuApi = {
  list: () => api.get('/menu').then((r) => r.data),
  categories: () => api.get('/menu/categories').then((r) => r.data),
};

export const billApi = {
  create: (payload) => api.post('/bills', payload).then((r) => r.data),
  list: (params) => api.get('/bills', { params }).then((r) => r.data),
  get: (id) => api.get(`/bills/${id}`).then((r) => r.data),
  todaySummary: () => api.get('/bills/today/summary').then((r) => r.data),
};

export const inventoryApi = {
  create: (payload) => api.post('/inventory', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/inventory/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/inventory/${id}`).then((r) => r.data),
  list: (params) => api.get('/inventory', { params }).then((r) => r.data),
  suggestions: () => api.get('/inventory/suggestions').then((r) => r.data),
  dashboard: () => api.get('/inventory/dashboard/stats').then((r) => r.data),
};

export const dashboardApi = {
  stats: () => api.get('/dashboard/stats').then((r) => r.data),
};


export const pendingApi = {
  create: (payload) => api.post('/pending', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/pending/${id}`, payload).then((r) => r.data),
  list: (params) => api.get('/pending', { params }).then((r) => r.data),
};


export const expenseApi = {
  create: (formData) => api.post('/expenses', formData, { timeout: 30000 }).then((r) => r.data),
  update: (id, formData) => api.put(`/expenses/${id}`, formData, { timeout: 30000 }).then((r) => r.data),
  remove: (id) => api.delete(`/expenses/${id}`).then((r) => r.data),
  list: (params) => api.get('/expenses', { params }).then((r) => r.data),
  receiptUrl: (id) => `${api.defaults.baseURL}/expenses/${id}/receipt`,
};

export const packageApi = {
  create: (payload) => api.post('/packages', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/packages/${id}`, payload).then((r) => r.data),
  list: (params) => api.get('/packages', { params }).then((r) => r.data),
};



export const payoutApi = {
  create: (payload) => api.post('/payouts', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/payouts/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/payouts/${id}`).then((r) => r.data),
  list: (params) => api.get('/payouts', { params }).then((r) => r.data),
};



export const reportApi = {
  items: (params) => api.get('/reports/items', { params }).then((r) => r.data),
};




export default api;
