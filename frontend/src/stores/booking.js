import { reactive } from 'vue'
import authService from '../services/authService'
import movieService from '../services/movieService'
import theatreService from '../services/theatreService'
import showService from '../services/showService'
import bookingService from '../services/bookingService'
import paymentService from '../services/paymentService'
import { ApiError } from '../services/api'
import {
  adaptMovie,
  adaptSeat,
  adaptShow,
  groupShowsByTheatre,
  mapBooking,
} from '../services/adapters'
import { MAX_SEATS_PER_BOOKING } from '../constants'
import { todayISO } from '../utils/format'

let toastTimer = null
let lockTimer = null

const state = reactive({
  /** 1 = movies, 2 = theatre & showtime, 3 = seats, 4 = summary */
  step: 1,
  initialized: false,

  cities: [],
  cityId: null,
  date: todayISO(),
  genre: 'All',
  query: '',

  movies: [],
  upcoming: [],
  moviesLoading: false,
  moviesError: '',

  movieId: null,
  selectedMovie: null,

  theatres: [],
  showsLoading: false,
  showsError: '',

  theatreId: null,
  show: null,

  seatMap: null,
  seats: [],
  seatsLoading: false,
  seatsError: '',
  lockExpiresAt: null,
  lockSeconds: 0,
  locking: false,

  customer: { name: '', email: '', phone: '' },
  payment: 'upi',

  confirmation: null,
  bookings: [],
  bookingsLoading: false,

  user: null,
  authLoading: true,
  authOpen: false,
  authMode: 'login',
  authError: '',
  authSubmitting: false,

  paying: false,
  paymentError: '',
  pendingBooking: null,
  pendingOrder: null,

  toast: null,
})

function scrollToTop() {
  try {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  } catch {
    /* no-op */
  }
}

function stopLockTimer() {
  window.clearInterval(lockTimer)
  lockTimer = null
  state.lockSeconds = 0
}

function startLockTimer() {
  stopLockTimer()
  if (!state.lockExpiresAt) return
  const tick = () => {
    const remaining = Math.max(
      0,
      Math.ceil((new Date(state.lockExpiresAt).getTime() - Date.now()) / 1000),
    )
    state.lockSeconds = remaining
    if (remaining <= 0) {
      state.lockExpiresAt = null
      stopLockTimer()
      booking.showToast('Your seat hold expired. Please select seats again.', 'warn')
      if (state.step >= 3) void booking.loadSeats()
    }
  }
  tick()
  lockTimer = window.setInterval(tick, 1000)
}

function applyUser(user) {
  state.user = user
  if (user) {
    state.customer = {
      name: state.customer.name || user.name || '',
      email: user.email || '',
      phone: state.customer.phone || user.phone || '',
    }
  }
}

function handleError(error, fallback) {
  if (error instanceof ApiError) return error.message
  return error?.message || fallback
}

export const booking = {
  state,
  maxSeats: MAX_SEATS_PER_BOOKING,

  get city() {
    return state.cities.find((city) => city.id === Number(state.cityId)) ?? state.cities[0] ?? null
  },
  get cityName() {
    return this.city?.name ?? 'your city'
  },
  get movie() {
    return state.selectedMovie
  },
  get featured() {
    return state.movies[0] ?? null
  },
  get isGuest() {
    return !state.user
  },
  get theatre() {
    return state.theatres.find((theatre) => theatre.id === Number(state.theatreId)) ?? null
  },
  get show() {
    return state.show
  },
  get seats() {
    return state.seats
  },
  get seatCount() {
    return state.seats.length
  },
  get seatRows() {
    const rows = {}
    for (const seat of state.seatMap?.seats ?? []) {
      if (!rows[seat.row]) rows[seat.row] = []
      rows[seat.row].push(seat)
    }
    for (const row of Object.keys(rows)) {
      rows[row].sort((a, b) => a.number - b.number)
    }
    return rows
  },
  get genres() {
    const set = new Set()
    for (const movie of [...state.movies, ...state.upcoming]) {
      for (const genre of movie.genres) set.add(genre)
    }
    return [...set].sort()
  },
  /** Seat map grouped into price tiers and rows, ready for the UI. */
  get seatTiers() {
    const order = ['SILVER', 'GOLD', 'PLATINUM']
    const labels = { PLATINUM: 'Platinum', GOLD: 'Gold', SILVER: 'Silver' }
    const seats = state.seatMap?.seats ?? []
    const prices = state.seatMap?.show?.prices ?? {}
    const tiers = new Map()

    for (const seat of seats) {
      const key = seat.category || 'SILVER'
      if (!tiers.has(key)) {
        tiers.set(key, {
          key,
          label: labels[key] ?? key,
          price: prices[key.toLowerCase()] ?? seat.price ?? 0,
          rows: new Map(),
        })
      }
      const tier = tiers.get(key)
      if (!tier.rows.has(seat.row)) tier.rows.set(seat.row, [])
      tier.rows.get(seat.row).push(seat)
    }

    return [...tiers.values()]
      .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
      .map((tier) => ({
        ...tier,
        rows: [...tier.rows.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([row, rowSeats]) => ({
            row,
            seats: rowSeats.sort((a, b) => a.number - b.number),
          })),
      }))
  },
  get seatColumns() {
    const max = (state.seatMap?.seats ?? []).reduce(
      (highest, seat) => Math.max(highest, seat.number),
      0,
    )
    return max
  },
  get seatSummary() {
    return state.seatMap?.summary ?? { total: 0, available: 0, locked: 0, booked: 0 }
  },
  get pricing() {
    return (
      state.seatMap?.pricing ?? {
        convenienceFeePerSeat: 30,
        gstPercent: 18,
      }
    )
  },
  get convenienceFeePerSeat() {
    return this.pricing.convenienceFeePerSeat
  },
  get subtotal() {
    return state.seats.reduce((sum, seat) => sum + seat.price, 0)
  },
  get convenienceFee() {
    return state.seats.length * this.convenienceFeePerSeat
  },
  get gstAmount() {
    return Math.round((this.convenienceFee * (this.pricing.gstPercent ?? 0)) / 100)
  },
  get total() {
    return this.subtotal + this.convenienceFee + this.gstAmount
  },
  get lockCountdown() {
    if (!state.lockExpiresAt || state.lockSeconds <= 0) return ''
    const minutes = Math.floor(state.lockSeconds / 60)
    const seconds = String(state.lockSeconds % 60).padStart(2, '0')
    return `${minutes}:${seconds}`
  },

  canGoToStep(target) {
    if (target === 1) return true
    if (target === 2) return Boolean(state.movieId)
    if (target === 3) return Boolean(state.movieId && state.show)
    if (target === 4) return Boolean(state.movieId && state.show && state.seats.length > 0)
    return false
  },

  async goToStep(target) {
    if (!this.canGoToStep(target) || target === state.step) return false
    if (target === 4) {
      const locked = await this.lockSelectedSeats()
      if (!locked) return false
    }
    if (target < 4 && state.pendingBooking) {
      await this.cancelPendingBooking()
    }
    if (target <= 2 && state.step >= 3) {
      await this.releaseLocks()
    }
    state.step = target
    scrollToTop()
    if (target === 2) void this.loadTheatres()
    return true
  },

  /** Drop a not-yet-paid booking so the user can edit their selection. */
  async cancelPendingBooking() {
    const pending = state.pendingBooking
    state.pendingBooking = null
    state.pendingOrder = null
    if (!pending?.id) return
    try {
      await bookingService.cancel(pending.id, 'Changed seat selection')
    } catch {
      /* the seat hold will expire on its own */
    }
  },

  async bootstrap() {
    if (state.initialized) return
    state.initialized = true
    try {
      const cities = await theatreService.cities()
      state.cities = cities
      if (!state.cityId) state.cityId = cities[0]?.id ?? null
    } catch (error) {
      this.showToast(handleError(error, 'Could not load cities.'), 'error')
    }

    if (state.cityId) void this.loadMovies()

    try {
      if (authService.hasToken()) {
        const me = await authService.me()
        if (me) {
          applyUser(me)
          await this.loadBookings()
        }
      }
    } catch {
      /* expired session is handled by the API layer */
    } finally {
      state.authLoading = false
    }
  },

  async loadMovies() {
    state.moviesLoading = true
    state.moviesError = ''
    try {
      const [nowShowing, comingSoon] = await Promise.all([
        movieService.nowShowing({ limit: 100, cityId: state.cityId ?? undefined }),
        movieService.comingSoon({ limit: 100 }),
      ])
      state.movies = nowShowing.movies.map(adaptMovie)
      state.upcoming = comingSoon.movies.map(adaptMovie)
      if (state.movieId) {
        state.selectedMovie =
          [...state.movies, ...state.upcoming].find(
            (movie) => movie.id === Number(state.movieId),
          ) ?? state.selectedMovie
      }
    } catch (error) {
      state.moviesError = handleError(error, 'Could not load movies.')
    } finally {
      state.moviesLoading = false
    }
  },

  async setCity(cityId) {
    const nextId = Number(cityId)
    if (!nextId || nextId === Number(state.cityId)) return
    if (state.step >= 3) await this.releaseLocks()
    await this.cancelPendingBooking()
    state.cityId = nextId
    state.theatreId = null
    state.show = null
    state.seats = []
    state.seatMap = null
    state.lockExpiresAt = null
    stopLockTimer()
    if (state.step >= 3) state.step = 2
    await this.loadMovies()
    if (state.movieId) void this.loadTheatres()
    scrollToTop()
  },

  async setDate(dateISO) {
    if (dateISO === state.date) return
    if (state.step >= 3) await this.releaseLocks()
    await this.cancelPendingBooking()
    state.date = dateISO
    state.theatreId = null
    state.show = null
    state.seats = []
    state.seatMap = null
    state.lockExpiresAt = null
    stopLockTimer()
    if (state.step >= 3) state.step = 2
    if (state.movieId) void this.loadTheatres()
    scrollToTop()
  },

  setGenre(genre) {
    state.genre = genre
  },

  setQuery(query) {
    state.query = query
  },

  async selectMovie(movieId) {
    const id = Number(movieId)
    if (!id) return
    await this.cancelPendingBooking()
    state.movieId = id
    state.selectedMovie =
      [...state.movies, ...state.upcoming].find((movie) => movie.id === id) ?? null
    if (!state.selectedMovie) {
      try {
        state.selectedMovie = adaptMovie(await movieService.getById(id))
      } catch {
        state.selectedMovie = null
      }
    }
    state.theatreId = null
    state.show = null
    state.seats = []
    state.seatMap = null
    state.lockExpiresAt = null
    stopLockTimer()
    state.step = 2
    scrollToTop()
    await this.loadTheatres()
  },

  async loadTheatres() {
    if (!state.movieId || !state.cityId) {
      state.theatres = []
      return
    }
    state.showsLoading = true
    state.showsError = ''
    try {
      const shows = await showService.list({
        movieId: state.movieId,
        cityId: state.cityId,
        date: state.date,
      })
      state.theatres = groupShowsByTheatre(shows)
      if (state.show) {
        const match = shows.find((show) => show.id === state.show.id)
        if (match) state.show = adaptShow(match)
      }
    } catch (error) {
      state.showsError = handleError(error, 'Could not load showtimes.')
      state.theatres = []
    } finally {
      state.showsLoading = false
    }
  },

  async selectShow(theatreId, show) {
    if (!show) return
    const showChanged = state.show?.id !== show.id
    if (showChanged) await this.cancelPendingBooking()
    state.theatreId = Number(theatreId)
    state.show = adaptShow(show)
    if (state.selectedMovie?.id !== state.show.movieId) {
      state.movieId = state.show.movieId
      state.selectedMovie =
        state.movies.find((movie) => movie.id === state.show.movieId) ?? state.selectedMovie
    }
    if (showChanged) {
      state.seats = []
      state.lockExpiresAt = null
      stopLockTimer()
    }
    state.step = 3
    scrollToTop()
    await this.loadSeats()
  },

  async loadSeats() {
    if (!state.show) return false
    state.seatsLoading = true
    state.seatsError = ''
    try {
      const data = await showService.seats(state.show.id)
      const seats = data.seats.map(adaptSeat)
      state.seatMap = { ...data, seats }
      const selectedIds = new Set(state.seats.map((seat) => seat.id))
      state.seats = seats
        .filter(
          (seat) =>
            selectedIds.has(seat.id) && (seat.status === 'AVAILABLE' || seat.lockedByMe),
        )
        .map((seat) => ({ ...seat }))
      const locked = seats.filter(
        (seat) => seat.lockedByMe && seat.status === 'LOCKED' && seat.lockedUntil,
      )
      if (locked.length) {
        const earliest = locked
          .map((seat) => new Date(seat.lockedUntil).getTime())
          .sort((a, b) => a - b)[0]
        state.lockExpiresAt = new Date(earliest).toISOString()
        startLockTimer()
      }
      if (data.show) state.show = adaptShow({ ...data.show, movie: data.show.movie })
      return true
    } catch (error) {
      state.seatsError = handleError(error, 'Could not load seat availability.')
      return false
    } finally {
      state.seatsLoading = false
    }
  },

  toggleSeat(seat) {
    if (!seat) return
    if (seat.status === 'BOOKED') return
    if (seat.status === 'LOCKED' && !seat.lockedByMe) return

    const index = state.seats.findIndex((entry) => entry.id === seat.id)
    if (index >= 0) {
      state.seats.splice(index, 1)
      return
    }
    if (state.seats.length >= MAX_SEATS_PER_BOOKING) {
      this.showToast(`You can book up to ${MAX_SEATS_PER_BOOKING} seats in one go.`, 'warn')
      return
    }
    state.seats.push({ ...seat })
    state.seats.sort((a, b) => (a.row === b.row ? a.number - b.number : a.row.localeCompare(b.row)))
  },

  async lockSelectedSeats({ silent = false } = {}) {
    if (!state.show || !state.seats.length) return false
    if (!state.user) {
      state.authMode = 'login'
      state.authOpen = true
      if (!silent) this.showToast('Sign in to hold your seats.', 'info')
      return false
    }
    if (state.locking) return false
    state.locking = true
    try {
      const result = await showService.lockSeats(
        state.show.id,
        state.seats.map((seat) => seat.seatId),
      )
      state.lockExpiresAt = result.expiresAt
      startLockTimer()
      state.seats = state.seats.map((seat) => ({
        ...seat,
        status: 'LOCKED',
        lockedByMe: true,
      }))
      state.seatMap = {
        ...state.seatMap,
        seats: (state.seatMap?.seats ?? []).map((seat) =>
          state.seats.some((entry) => entry.id === seat.id)
            ? { ...seat, status: 'LOCKED', lockedByMe: true }
            : seat,
        ),
      }
      if (!silent) this.showToast('Seats held for a few minutes. Complete payment to confirm.', 'success')
      return true
    } catch (error) {
      const code = error?.errorCode
      if (error?.status === 401) {
        state.user = null
        state.authMode = 'login'
        state.authOpen = true
      } else if (['SEATS_UNAVAILABLE', 'INVALID_SEATS', 'SEAT_LOCK_EXPIRED', 'SHOW_CANCELLED'].includes(code)) {
        this.showToast(error.message, 'error')
        await this.loadSeats()
      } else {
        this.showToast(handleError(error, 'Could not hold seats.'), 'error')
      }
      return false
    } finally {
      state.locking = false
    }
  },

  async releaseLocks() {
    if (!state.show || !state.user) {
      state.lockExpiresAt = null
      stopLockTimer()
      return
    }
    try {
      await showService.unlockSeats(state.show.id)
    } catch {
      /* locks will expire on their own */
    }
    state.lockExpiresAt = null
    stopLockTimer()
    state.seats = state.seats.map((seat) => ({ ...seat, status: 'AVAILABLE', lockedByMe: false }))
    state.seatMap = {
      ...state.seatMap,
      seats: (state.seatMap?.seats ?? []).map((seat) =>
        state.seats.some((entry) => entry.id === seat.id)
          ? { ...seat, status: 'AVAILABLE', lockedByMe: false }
          : seat,
      ),
    }
  },

  updateCustomer(field, value) {
    if (field in state.customer) state.customer[field] = value
  },

  setPayment(method) {
    state.payment = method
  },

  openAuth(mode = 'login') {
    state.authMode = mode
    state.authError = ''
    state.authOpen = true
  },

  closeAuth() {
    state.authOpen = false
    state.authError = ''
  },

  setAuthMode(mode) {
    state.authMode = mode
    state.authError = ''
  },

  async submitAuth(payload) {
    state.authSubmitting = true
    state.authError = ''
    try {
      const result =
        state.authMode === 'register'
          ? await authService.register(payload)
          : await authService.login({ email: payload.email, password: payload.password })
      applyUser(result.user)
      state.authOpen = false
      this.showToast(
        state.authMode === 'register' ? 'Account created. Welcome to NEXTROW!' : 'Welcome back!',
        'success',
      )
      await this.loadBookings()
      if (state.step === 3) void this.loadSeats()
      return true
    } catch (error) {
      state.authError = handleError(error, 'Could not sign in.')
      return false
    } finally {
      state.authSubmitting = false
    }
  },

  async logout() {
    if (state.show) await this.releaseLocks().catch(() => undefined)
    try {
      await authService.logout()
    } catch {
      /* token is cleared locally regardless */
    }
    state.user = null
    state.bookings = []
    state.confirmation = null
    state.pendingBooking = null
    state.pendingOrder = null
    state.customer = { name: '', email: '', phone: '' }
    this.showToast('Signed out.', 'info')
  },

  async loadBookings() {
    if (!state.user) {
      state.bookings = []
      return
    }
    state.bookingsLoading = true
    try {
      const { bookings } = await bookingService.list({ limit: 30 })
      state.bookings = bookings.map((bookingItem) =>
        mapBooking(bookingItem, { user: state.user }),
      )
    } catch (error) {
      if (error?.status !== 401) {
        this.showToast(handleError(error, 'Could not load your bookings.'), 'error')
      }
    } finally {
      state.bookingsLoading = false
    }
  },

  async pay() {
    if (state.paying) return null
    if (!state.user) {
      this.openAuth('login')
      this.showToast('Sign in to complete your booking.', 'info')
      return null
    }
    if (!state.show || !state.seats.length) {
      this.showToast('Select at least one seat before paying.', 'error')
      return null
    }

    state.paying = true
    state.paymentError = ''
    try {
      let bookingRecord = state.pendingBooking

      if (!bookingRecord) {
        const locked = await this.lockSelectedSeats({ silent: true })
        if (!locked) throw new Error('Your seats could not be held. Please pick them again.')
        const created = await bookingService.create(
          state.show.id,
          state.seats.map((seat) => seat.seatId),
        )
        bookingRecord = created.booking
        state.pendingBooking = bookingRecord
        stopLockTimer()
        state.lockExpiresAt = null
      }

      let order = state.pendingOrder
      if (!order) {
        order = await paymentService.createOrder(bookingRecord.id)
        state.pendingOrder = order
      }

      let verification
      if (order.order.provider === 'razorpay') {
        const paymentResult = await paymentService.payWithRazorpay(order.order, {
          bookingReference: bookingRecord.bookingReference,
          customer: state.customer,
        })
        verification = await paymentService.verify({
          bookingId: bookingRecord.id,
          ...paymentResult,
          paymentMethod: state.payment,
        })
      } else {
        // Mock provider: the backend still validates the order and amount.
        await new Promise((resolve) => window.setTimeout(resolve, 650))
        verification = await paymentService.verify({
          bookingId: bookingRecord.id,
          gatewayOrderId: order.order.id,
          paymentMethod: state.payment,
        })
      }

      const confirmed = verification.booking
      let ticket = null
      try {
        ticket = await bookingService.ticket(confirmed.id)
      } catch {
        /* the booking is confirmed; the ticket QR can be retried from history */
      }

      const confirmation = mapBooking(confirmed, {
        user: state.user,
        ticket,
        customer: state.customer,
        paymentMethod: state.payment,
      })

      state.confirmation = confirmation
      state.pendingBooking = null
      state.pendingOrder = null
      state.paymentError = ''
      state.seats = []
      if (confirmation) {
        state.bookings = [confirmation, ...state.bookings.filter((item) => item.id !== confirmation.id)]
      }
      state.step = 4
      scrollToTop()
      void this.loadBookings()
      return confirmation
    } catch (error) {
      state.paymentError = handleError(error, 'Payment could not be completed.')
      const code = error?.errorCode
      if (['SEAT_LOCK_EXPIRED', 'SEATS_NOT_LOCKED', 'SEAT_HOLD_INVALID', 'PAYMENT_WINDOW_EXPIRED'].includes(code)) {
        state.pendingBooking = null
        state.pendingOrder = null
        await this.loadSeats()
      }
      this.showToast(state.paymentError, 'error')
      return null
    } finally {
      state.paying = false
    }
  },

  /** Compatibility alias used by a few components. */
  confirmBooking() {
    return this.pay()
  },

  startNewBooking() {
    state.confirmation = null
    state.step = 1
    state.movieId = null
    state.selectedMovie = null
    state.theatreId = null
    state.show = null
    state.seats = []
    state.seatMap = null
    state.theatres = []
    state.lockExpiresAt = null
    state.pendingBooking = null
    state.pendingOrder = null
    state.paymentError = ''
    state.customer = {
      name: state.user?.name ?? '',
      email: state.user?.email ?? '',
      phone: state.user?.phone ?? '',
    }
    state.payment = 'upi'
    stopLockTimer()
    scrollToTop()
  },

  /** Bookings live in the account now; this only clears the local cache. */
  clearHistory() {
    state.bookings = []
    this.showToast('Bookings stay safe in your NEXTROW account.', 'info')
  },

  showToast(message, type = 'info') {
    state.toast = { id: Date.now(), message, type }
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      state.toast = null
    }, 3600)
  },

  dismissToast() {
    window.clearTimeout(toastTimer)
    state.toast = null
  },
}

// A global 401 from the API layer means the JWT was revoked or expired.
if (typeof window !== 'undefined') {
  window.addEventListener('nextrow:unauthorized', () => {
    if (state.user) {
      state.user = null
      state.bookings = []
      state.toast = {
        id: Date.now(),
        message: 'Your session expired. Please sign in again.',
        type: 'warn',
      }
    }
  })
}

export default booking
