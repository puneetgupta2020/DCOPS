import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('dc_ops_session_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

// Projects API
export const getProjects = (params) => api.get('/projects', { params });
export const getProjectById = (id) => api.get(`/projects/${id}`);
export const createProject = (data) => api.post('/projects', data);
export const updateProject = (id, data) => api.put(`/projects/${id}`, data);
export const deleteProject = (id) => api.delete(`/projects/${id}`);
export const uploadProjectImage = (projectId, formData) =>
  api.post(`/projects/${projectId}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
export const getProjectImages = (projectId) =>
  api.get(`/projects/${projectId}/images`);
export const getProjectImageContent = (projectId, imageId) =>
  api.get(`/projects/${projectId}/images/${imageId}/content`, { responseType: 'blob' });
export const deleteProjectImage = (projectId, imageId) =>
  api.delete(`/projects/${projectId}/images/${imageId}`);
export const updateChecklistStep = (projectId, stepId, data) =>
  api.put(`/projects/${projectId}/checklist/${stepId}`, data);
export const addChecklistStep = (projectId, data) =>
  api.post(`/projects/${projectId}/checklist`, data);

// Staff Progress API
export const getStaffProgress = (projectId) =>
  api.get(`/projects/${projectId}/staff-progress`);
export const updateStaffProgress = (projectId, staffId, data) =>
  api.put(`/projects/${projectId}/staff-progress/${staffId}`, data);
export const updateStaffChecklistStep = (projectId, staffId, stepId, data) =>
  api.put(`/projects/${projectId}/staff-progress/${staffId}/checklist/${stepId}`, data);

// Assets API
export const getAssets = (params) => api.get('/assets', { params });
export const getAssetById = (id) => api.get(`/assets/${id}`);
export const createAsset = (data) => api.post('/assets', data);
export const updateAsset = (id, data) => api.put(`/assets/${id}`, data);
export const deleteAsset = (id) => api.delete(`/assets/${id}`);

// Users & Staff API
export const getUsers = () => api.get('/auth/users');
export const getCurrentUser = () => api.get('/auth/me');
export const login = (username, password, role) => api.post('/auth/login', { username, password, role });
export const createStaff = (data) => api.post('/auth/users', data);
export const updateStaff = (id, data) => api.put(`/auth/users/${id}`, data);
export const deleteStaff = (id) => api.delete(`/auth/users/${id}`);

// Project roles API
export const getRoles = (includeInactive = false) =>
  api.get('/roles', { params: includeInactive ? { includeInactive: 'true' } : undefined });
export const createRole = (data) => api.post('/roles', data);
export const updateRole = (id, data) => api.put(`/roles/${id}`, data);
export const deactivateRole = (id) => api.delete(`/roles/${id}`);

// Dashboard Stats API
export const getStats = () => api.get('/stats');

// Categories & Dynamic UID API
export const getCategories = () => api.get('/categories');
export const getCategoryById = (id) => api.get(`/categories/${id}`);
export const createCategory = (data) => api.post('/categories', data);
export const updateCategory = (id, data) => api.put(`/categories/${id}`, data);
export const deleteCategory = (id) => api.delete(`/categories/${id}`);
export const getNextCategoryUID = (category) => api.get('/categories/next-uid', { params: { category } });
// Service CRUD API
export const getServices = () => api.get('/categories/services');
export const createService = (data) => api.post('/categories/services', data);
export const updateService = (id, data) => api.put(`/categories/services/${id}`, data);
export const deleteService = (id) => api.delete(`/categories/services/${id}`);

// Checklist template configuration API
export const getChecklistTemplateConfigs = () => api.get('/checklist-templates');
export const createChecklistTemplateConfig = (data) => api.post('/checklist-templates', data);
export const updateChecklistTemplateConfig = (id, data) => api.put(`/checklist-templates/${id}`, data);
export const deleteChecklistTemplateConfig = (id) => api.delete(`/checklist-templates/${id}`);

// Location CRUD API
export const getLocations = () => api.get('/categories/locations');
export const createLocation = (data) => api.post('/categories/locations', data);
export const updateLocation = (id, data) => api.put(`/categories/locations/${id}`, data);
export const deleteLocation = (id) => api.delete(`/categories/locations/${id}`);

// Category Document API
export const uploadCategoryDocument = (categoryId, formData) =>
  api.post(`/categories/${categoryId}/documents`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
export const getCategoryDocuments = (categoryId) =>
  api.get(`/categories/${categoryId}/documents`);
export const deleteCategoryDocument = (documentId) =>
  api.delete(`/categories/documents/${documentId}`);

export default api;
