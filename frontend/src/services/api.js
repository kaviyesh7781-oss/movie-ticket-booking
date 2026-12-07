const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const TOKEN_KEY = 'nextrow.auth.token'

export class ApiError extends Error {
  constructor(message, { status = 0, errorCode = 'NETWORK_ERROR', details = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errorCode = errorCode
    this.details = details
  }
}

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage unavailable */
  }
}

function buildQuery(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

async function request(path, { method = 'GET', body, params, auth = true, timeout = 15000 } = {}) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeout)
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (error) {
    window.clearTimeout(timer)
    if (error?.name === 'AbortError') {
      throw new ApiError('The server took too long to respond. Please try again.', {
        errorCode: 'REQUEST_TIMEOUT',
      })
    }
    throw new ApiError(
      'Cannot reach the NEXTROW server. Check that the backend is running on port 5000.',
      { errorCode: 'NETWORK_ERROR' },
    )
  } finally {
    window.clearTimeout(timer)
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok || payload?.success === false) {
    if (response.status === 401 && auth && getToken()) {
      setToken(null)
      window.dispatchEvent(new CustomEvent('nextrow:unauthorized'))
    }
    throw new ApiError(payload?.message || `Request failed (${response.status})`, {
      status: response.status,
      errorCode: payload?.errorCode || 'REQUEST_FAILED',
      details: payload?.details,
    })
  }

  return payload
}

export const api = {
  baseUrl: API_URL,
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
  request,
}
