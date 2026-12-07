import { api } from './api'

export const bookingService = {
  async create(showId, seatIds) {
    const response = await api.post('/bookings', { showId, seatIds })
    return response.data
  },

  async list(params = {}) {
    const response = await api.get('/bookings', { params })
    return { bookings: response.data, pagination: response.pagination }
  },

  async getById(id) {
    const response = await api.get(`/bookings/${id}`)
    return response.data
  },

  async cancel(id, reason) {
    const response = await api.post(`/bookings/${id}/cancel`, { reason })
    return response.data
  },

  async ticket(id) {
    const response = await api.get(`/bookings/${id}/ticket`)
    return response.data
  },
}

export default bookingService
