import { api } from './api'

export const showService = {
  async list(params = {}) {
    const response = await api.get('/shows', { params, auth: false })
    return response.data
  },

  async getById(id) {
    const response = await api.get(`/shows/${id}`, { auth: false })
    return response.data
  },

  async seats(showId) {
    const response = await api.get(`/shows/${showId}/seats`, { auth: false })
    return response.data
  },

  async lockSeats(showId, seatIds) {
    const response = await api.post(`/shows/${showId}/seats/lock`, { seatIds })
    return response.data
  },

  async unlockSeats(showId) {
    const response = await api.delete(`/shows/${showId}/seats/lock`)
    return response.data
  },
}

export default showService
