import { api, getToken, setToken } from './api'

export const authService = {
  async register(payload) {
    const response = await api.post('/auth/register', payload, { auth: false })
    setToken(response.data.accessToken)
    return response.data
  },

  async login(payload) {
    const response = await api.post('/auth/login', payload, { auth: false })
    setToken(response.data.accessToken)
    return response.data
  },

  async me() {
    if (!getToken()) return null
    const response = await api.get('/auth/me')
    return response.data
  },

  async logout() {
    try {
      await api.post('/auth/logout')
    } finally {
      setToken(null)
    }
  },

  async updateProfile(payload) {
    const response = await api.patch('/auth/me', payload)
    return response.data
  },

  hasToken: () => Boolean(getToken()),
  setToken,
  getToken,
}

export default authService
