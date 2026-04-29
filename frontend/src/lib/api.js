import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor - attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// =================== AUTH ===================
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

// =================== PROFILES ===================
export const profileAPI = {
  get: (id) => api.get(`/profiles/${id}`),
  update: (data) => api.put('/profiles', data),
  setSports: (sports) => api.post('/profiles/sports', { sports }),
  getNearby: (params) => api.get('/profiles/nearby', { params }),
  getAllSports: () => api.get('/profiles/sports'),
};

// =================== VENUES ===================
export const venueAPI = {
  list: (params) => api.get('/venues', { params }),
  get: (id) => api.get(`/venues/${id}`),
  getNearby: (params) => api.get('/venues/nearby', { params }),
  getSlots: (id, date) => api.get(`/venues/${id}/slots`, { params: { date } }),
  create: (data) => api.post('/venues', data),
  createSlots: (id, data) => api.post(`/venues/${id}/slots`, data),
  getOwnerVenues: () => api.get('/venues/owner'),
  update: (id, data) => api.put(`/venues/${id}`, data),
};

// =================== BOOKINGS + PAYMENTS ===================
export const bookingAPI = {
  create: (data) => api.post('/bookings', data),
  verify: (data) => api.post('/bookings/verify', data),
  cancel: (id) => api.put(`/bookings/${id}/cancel`),
  getMy: () => api.get('/bookings/my'),
  getVenueBookings: (venueId) => api.get(`/bookings/venue/${venueId}`),
};

// =================== MATCHES ===================
export const matchAPI = {
  list: (params) => api.get('/matches', { params }),
  get: (id) => api.get(`/matches/${id}`),
  getNearby: (params) => api.get('/matches/nearby', { params }),
  create: (data) => api.post('/matches', data),
  join: (id, data) => api.post(`/matches/${id}/join`, data),
  leave: (id) => api.post(`/matches/${id}/leave`),
  updateStatus: (id, status) => api.put(`/matches/${id}/status`, { status }),
};

// =================== SCORECARDS ===================
export const scorecardAPI = {
  get: (matchId) => api.get(`/scorecards/${matchId}`),
  update: (matchId, data) => api.put(`/scorecards/${matchId}`, data),
};

// =================== CHAT ===================
export const chatAPI = {
  list: () => api.get('/chats'),
  getMessages: (id, params) => api.get(`/chats/${id}/messages`, { params }),
  createDirect: (userId) => api.post('/chats/direct', { userId }),
};

// =================== SPONSORS ===================
export const sponsorAPI = {
  list: () => api.get('/sponsors/list'),
  browsePlayers: (params) => api.get('/sponsors/players', { params }),
  createProfile: (data) => api.post('/sponsors/profile', data),
  requestSponsorship: (data) => api.post('/sponsors/request', data),
  getRequests: () => api.get('/sponsors/requests'),
  getMyRequests: () => api.get('/sponsors/my-requests'),
  updateRequest: (id, status) => api.put(`/sponsors/requests/${id}`, { status }),
};

// =================== AI ===================
export const aiAPI = {
  playerMatch: (params) => api.get('/ai/player-match', { params }),
  matchSuggestions: () => api.get('/ai/match-suggestions'),
  venueSuggestions: (params) => api.get('/ai/venue-suggestions', { params }),
  sponsorMatch: () => api.get('/ai/sponsor-match'),
  performance: (userId) => api.get(`/ai/performance/${userId || ''}`),
};

export default api;
