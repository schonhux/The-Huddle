import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 8000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('huddleToken')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 503) {
      const msg = error.response.data?.message || 'Service temporarily unavailable'
      error.huddle503 = true
      error.message = msg
    }
    return Promise.reject(error)
  },
)

export default api
