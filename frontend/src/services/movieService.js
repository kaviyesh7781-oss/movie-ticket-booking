import { api } from './api'

export const movieService = {
  async list(params = {}) {
    const response = await api.get('/movies', { params, auth: false })
    return { movies: response.data, pagination: response.pagination }
  },

  async nowShowing(params = {}) {
    const response = await api.get('/movies/now-showing', { params, auth: false })
    return { movies: response.data, pagination: response.pagination }
  },

  async comingSoon(params = {}) {
    const response = await api.get('/movies/coming-soon', { params, auth: false })
    return { movies: response.data, pagination: response.pagination }
  },

  async search(query, params = {}) {
    const response = await api.get('/movies/search', {
      params: { query, ...params },
      auth: false,
    })
    return { movies: response.data, pagination: response.pagination }
  },

  async getById(id) {
    const response = await api.get(`/movies/${id}`, { auth: false })
    return response.data
  },
}

export default movieService
