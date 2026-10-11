import axios from 'axios';

const BASE =
  (typeof window !== 'undefined' && window.APP_CONFIG && window.APP_CONFIG.API_URL) ||
  process.env.REACT_APP_API_URL ||
  'http://localhost:8000/api';

const api = axios.create({ baseURL: BASE });

// attach token to every request
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('clinic_access');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// auto-refresh on 401
let refreshing = false;
api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry && !refreshing) {
      original._retry = true;
      refreshing = true;
      try {
        const refresh = localStorage.getItem('clinic_refresh');
        if (refresh) {
          const { data } = await axios.post(`${BASE}/auth/refresh/`, { refresh });
          localStorage.setItem('clinic_access', data.access);
          original.headers.Authorization = `Bearer ${data.access}`;
          refreshing = false;
          return api(original);
        }
      } catch {
        localStorage.removeItem('clinic_access');
        localStorage.removeItem('clinic_refresh');
      }
      refreshing = false;
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (username, password) => api.post('/auth/login/', { username, password }),
  me:    ()                   => api.get('/auth/me/'),
};

export const clinicApi = {
  list:         (params={}) => api.get('/clinics/', { params }),
  get:          (id)        => api.get(`/clinics/${id}/`),
  create:       (data)      => api.post('/clinics/', data),
  update:       (id, data)  => api.put(`/clinics/${id}/`, data),
  delete:       (id)        => api.delete(`/clinics/${id}/`),
  toggleActive: (id)        => api.post(`/clinics/${id}/toggle_active/`),
  slots:        (id)        => api.get(`/clinics/${id}/slots/`),
  stats:        ()          => api.get('/clinics/stats/'),
};

export const bookingApi = {
  list:   (params={}) => api.get('/bookings/', { params }),
  create: (data)      => api.post('/bookings/', data),
  delete: (id)        => api.delete(`/bookings/${id}/`),
  exportExcel: ()     => api.get('/bookings/export_excel/', { responseType: 'blob' }),
};
