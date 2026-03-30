import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || ''

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      
      try {
        const refreshToken = localStorage.getItem('refreshToken')
        if (refreshToken) {
          const response = await axios.post(`${API_URL}/api/auth/refresh`, {
            refreshToken
          })
          
          const { accessToken } = response.data
          localStorage.setItem('accessToken', accessToken)
          
          originalRequest.headers.Authorization = `Bearer ${accessToken}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
      }
    }
    
    return Promise.reject(error)
  }
)

// Auth API
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/api/auth/login', { username, password }),
  
  register: (data: { username: string; email?: string; password: string }) =>
    api.post('/api/auth/register', data),
  
  logout: () => api.post('/api/auth/logout'),
  
  me: () => api.get('/api/auth/me')
}

// Records API
export const recordsApi = {
  getAll: (params?: { startDate?: string; endDate?: string; limit?: number }) =>
    api.get('/api/records', { params }),
  
  getByDate: (date: string) => api.get(`/api/records/${date}`),
  
  create: (data: any) => api.post('/api/records', data),
  
  update: (date: string, data: any) => api.put(`/api/records/${date}`, data),
  
  delete: (date: string) => api.delete(`/api/records/${date}`)
}

// Analytics API
export const analyticsApi = {
  getSummary: (days?: number) => api.get('/api/analytics/summary', { params: { days } }),
  
  getTrends: (metric?: string, days?: number) => 
    api.get('/api/analytics/trends', { params: { metric, days } }),
  
  getInsights: () => api.get('/api/analytics/insights')
}

// Users API
export const usersApi = {
  getMe: () => api.get('/api/users/me'),
  
  updateMe: (data: { email?: string; password?: string }) =>
    api.put('/api/users/me', data),
  
  getPreferences: () => api.get('/api/users/me/preferences'),
  
  updatePreferences: (preferences: Record<string, string>) =>
    api.put('/api/users/me/preferences', { preferences })
}

export default api