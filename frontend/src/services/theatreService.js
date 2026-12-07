import { api } from './api'

export const theatreService = {
  async cities() {
    const response = await api.get('/cities', { auth: false })
    return response.data
  },

  async list(params = {}) {
    const response = await api.get('/theatres', { params, auth: false })
    return response.data
  },

  async getById(id) {
    const response = await api.get(`/theatres/${id}`, { auth: false })
    return response.data
  },
}

export default theatreService
