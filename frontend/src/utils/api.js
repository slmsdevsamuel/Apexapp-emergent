import axios from 'axios';

// Use relative URL for API calls - this works with any domain (preview or custom)
// The /api prefix is handled by the ingress/nginx which routes to the backend
const API_URL = '/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  createSession: (sessionId) => api.post('/auth/session', { session_id: sessionId }),
  logout: () => api.post('/auth/logout'),
};

// Client Profile
export const profileAPI = {
  create: (data) => api.post('/client-profile', data),
  getMe: () => api.get('/client-profile/me'),
  updateMe: (data) => api.put('/client-profile/me', data),
  changePassword: (currentPassword, newPassword) => api.post('/client-profile/change-password', {
    current_password: currentPassword,
    new_password: newPassword
  }),
  uploadLogo: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/client-profile/logo', formData);
  },
};

// Clients (Admin)
export const clientsAPI = {
  getAll: () => api.get('/clients'),
  create: (data) => api.post('/clients', data),
  getById: (id) => api.get(`/clients/${id}`),
  update: (id, data) => api.put(`/clients/${id}`, data, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    params: data
  }),
  updateFull: (id, data) => api.put(`/clients/${id}/full`, data),
  uploadLogo: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/clients/${id}/logo`, formData);
  },
  delete: (id) => api.delete(`/clients/${id}`),
};

// Projects
export const projectsAPI = {
  getAll: () => api.get('/projects'),
  create: (data) => api.post('/projects', data),
  getById: (id) => api.get(`/projects/${id}`),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  importTemplate: (id) => api.post(`/projects/${id}/import-template`),
  getPhases: (id) => api.get(`/projects/${id}/phases`),
  createPhase: (id, data) => api.post(`/projects/${id}/phases`, data),
  getFiles: (id) => api.get(`/projects/${id}/files`),
  uploadFile: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/projects/${id}/files`, formData);
  },
  deleteFile: (fileId) => api.delete(`/files/${fileId}`),
  // New Sectors API
  getSectors: (id) => api.get(`/projects/${id}/sectors`),
  createSector: (id, data) => api.post(`/projects/${id}/sectors`, data),
  deleteSector: (projectId, sectorId) => api.delete(`/projects/${projectId}/sectors/${sectorId}`),
  importSectorsTemplate: (id) => api.post(`/projects/${id}/import-sectors-template`),
  updateStepStatus: (projectId, sectorId, processId, stepId, status) => 
    api.put(`/projects/${projectId}/sectors/${sectorId}/processes/${processId}/steps/${stepId}?status=${status}`),
  addProcess: (projectId, sectorId, data) => 
    api.post(`/projects/${projectId}/sectors/${sectorId}/processes`, data),
  addStep: (projectId, sectorId, processId, data) => 
    api.post(`/projects/${projectId}/sectors/${sectorId}/processes/${processId}/steps`, data),
  deleteProcess: (projectId, sectorId, processId) => 
    api.delete(`/projects/${projectId}/sectors/${sectorId}/processes/${processId}`),
  deleteStep: (projectId, sectorId, processId, stepId) => 
    api.delete(`/projects/${projectId}/sectors/${sectorId}/processes/${processId}/steps/${stepId}`),
  uploadSectorIcon: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/sectors/upload-icon', formData);
  },
};

// Project Template
export const templateAPI = {
  get: () => api.get('/project-template'),
  update: (phases) => api.put('/project-template', phases),
  reset: () => api.post('/project-template/reset'),
};

// Sectors Template
export const sectorsTemplateAPI = {
  get: () => api.get('/sectors-template'),
  update: (sectors) => api.put('/sectors-template', sectors),
  reset: () => api.post('/sectors-template/reset'),
};

// Phases
export const phasesAPI = {
  update: (id, data) => api.put(`/phases/${id}`, data),
  reorder: (orders) => api.post('/phases/reorder', orders),
  delete: (id) => api.delete(`/phases/${id}`),
};

// Tickets
export const ticketsAPI = {
  getAll: () => api.get('/tickets'),
  create: (data, file) => {
    const formData = new FormData();
    Object.keys(data).forEach(key => {
      formData.append(key, data[key]);
    });
    if (file) {
      formData.append('file', file);
    }
    return api.post('/tickets', formData);
  },
  getById: (id) => api.get(`/tickets/${id}`),
  respond: (id, data) => api.post(`/tickets/${id}/respond`, data),
  resolve: (id) => api.post(`/tickets/${id}/resolve`),
  delete: (id) => api.delete(`/tickets/${id}`),
};

// Admins
export const adminsAPI = {
  getAll: () => api.get('/admins'),
  create: (data) => api.post('/admins', data),
  update: (id, data) => api.put(`/admins/${id}`, null, { params: data }),
  uploadPhoto: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/admins/${id}/photo`, formData);
  },
  delete: (id) => api.delete(`/admins/${id}`),
};

// Notifications
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.post(`/notifications/${id}/read`),
};

// Stats
export const statsAPI = {
  getAdminStats: () => api.get('/stats/admin'),
};

export default api;
