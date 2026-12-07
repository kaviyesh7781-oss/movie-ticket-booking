import { api } from './api'

export const seatService = {
  async availability(showId) {
    const response = await api.get(`/shows/${showId}/seats`, { auth: false })
    return response.data
  },

  async lock(showId, seatIds) {
    const response = await api.post(`/shows/${showId}/seats/lock`, { seatIds })
    return response.data
  },

  async release(showId) {
    const response = await api.delete(`/shows/${showId}/seats/lock`)
    return response.data
  },
}

export default seatService
