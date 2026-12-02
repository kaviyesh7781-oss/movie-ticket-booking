import { reactive } from 'vue'
import {
  getCityById,
  getMovieById,
  getTheatreById,
  seatTiersFor,
  MAX_SEATS_PER_BOOKING,
  CONVENIENCE_FEE_PER_SEAT,
} from '../data/catalog'
import { todayISO } from '../utils/format'

const STORAGE_KEY = 'nextrow.bookings.v1'
let toastTimer = null

function loadBookings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.id && item.movieId) : []
  } catch {
    return []
  }
}

function persistBookings(bookings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings.slice(0, 20)))
  } catch {
    /* Storage can be unavailable (private mode) — the flow still works. */
  }
}

function makeBookingCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(6)
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }
  const code = [...bytes].map((byte) => alphabet[byte % alphabet.length]).join('')
  return `NR-${code}`
}

function scrollToTop() {
  try {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  } catch {
    /* no-op */
  }
}

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

const state = reactive({
  /** 1 = movies, 2 = theatre & showtime, 3 = seats, 4 = summary */
  step: 1,
  cityId: 'mumbai',
  date: todayISO(),
  genre: 'All',
  query: '',

  movieId: null,
  theatreId: null,
  show: null,
  seats: [],

  customer: { name: '', email: '', phone: '' },
  payment: 'upi',

  confirmation: null,
  bookings: loadBookings(),
  toast: null,
})

/* ------------------------------------------------------------------ */
/* Store API                                                           */
/* ------------------------------------------------------------------ */

export const booking = {
  state,

  get city() {
    return getCityById(state.cityId)
  },
  get cityName() {
    return this.city.name
  },
  get movie() {
    return state.movieId ? getMovieById(state.movieId) : null
  },
  get theatre() {
    return state.theatreId ? getTheatreById(state.cityId, state.theatreId) : null
  },
  get show() {
    return state.show
  },
  get seatCount() {
    return state.seats.length
  },
  get subtotal() {
    return state.seats.reduce((sum, seat) => sum + seat.price, 0)
  },
  get convenienceFee() {
    return state.seats.length * CONVENIENCE_FEE_PER_SEAT
  },
  get total() {
    return this.subtotal + this.convenienceFee
  },
  get tierPrices() {
    return state.show ? seatTiersFor(state.show.price) : []
  },
  /** Seat ids already booked for the current show by earlier orders. */
  get confirmedSeatIds() {
    const showId = state.show?.id
    if (!showId) return []
    return state.bookings
      .filter((entry) => entry.showId === showId)
      .flatMap((entry) => entry.seats.map((seat) => seat.id))
  },

  canGoToStep(target) {
    if (target === 1) return true
    if (target === 2) return Boolean(state.movieId)
    if (target === 3) return Boolean(state.movieId && state.show)
    if (target === 4) return Boolean(state.movieId && state.show && state.seats.length > 0)
    return false
  },

  goToStep(target) {
    if (!this.canGoToStep(target) || target === state.step) return
    state.step = target
    scrollToTop()
  },

  setCity(cityId) {
    if (cityId === state.cityId) return
    state.cityId = cityId
    state.theatreId = null
    state.show = null
    state.seats = []
    if (state.step >= 3) state.step = 2
    scrollToTop()
  },

  setDate(dateISO) {
    if (dateISO === state.date) return
    state.date = dateISO
    state.theatreId = null
    state.show = null
    state.seats = []
    if (state.step >= 3) state.step = 2
    scrollToTop()
  },

  setGenre(genre) {
    state.genre = genre
  },

  setQuery(query) {
    state.query = query
  },

  selectMovie(movieId) {
    if (!movieId) return
    if (state.movieId === movieId && state.step === 2) return
    state.movieId = movieId
    state.theatreId = null
    state.show = null
    state.seats = []
    state.step = 2
    scrollToTop()
  },

  selectShow(theatreId, show) {
    if (!show) return
    const showChanged = state.show?.id !== show.id
    state.theatreId = theatreId
    state.show = show
    if (showChanged) state.seats = []
    state.step = 3
    scrollToTop()
  },

  toggleSeat(seat) {
    if (!seat) return
    const index = state.seats.findIndex((entry) => entry.id === seat.id)

    if (index >= 0) {
      state.seats.splice(index, 1)
      return
    }

    if (state.seats.length >= MAX_SEATS_PER_BOOKING) {
      this.showToast(
        `You can book up to ${MAX_SEATS_PER_BOOKING} seats in one go.`,
        'warn',
      )
      return
    }

    state.seats.push({ ...seat })
    state.seats.sort((a, b) => (a.row === b.row ? a.number - b.number : a.row.localeCompare(b.row)))
  },

  updateCustomer(field, value) {
    if (field in state.customer) state.customer[field] = value
  },

  setPayment(method) {
    state.payment = method
  },

  showToast(message, type = 'info') {
    state.toast = { id: Date.now(), message, type }
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      state.toast = null
    }, 3200)
  },

  dismissToast() {
    window.clearTimeout(toastTimer)
    state.toast = null
  },

  confirmBooking() {
    if (!state.show || !state.movieId || !state.seats.length) return null

    const movie = this.movie
    const theatre = this.theatre
    const show = state.show

    const ticketTotal = this.subtotal
    const fee = this.convenienceFee

    const booking = {
      id: makeBookingCode(),
      movieId: movie.id,
      movieTitle: movie.title,
      theatreId: show.id,
      theatreName: theatre?.name ?? 'Theatre',
      theatreArea: theatre?.area ?? '',
      cityId: state.cityId,
      cityName: this.cityName,
      date: state.date,
      showId: show.id,
      time: show.time,
      format: show.format,
      language: show.language,
      seats: state.seats.map((seat) => ({
        id: seat.id,
        tier: seat.tier,
        tierLabel: seat.tierLabel,
        price: seat.price,
      })),
      subtotal: ticketTotal,
      convenienceFee: fee,
      total: ticketTotal + fee,
      customer: { ...state.customer },
      payment: state.payment,
      createdAt: new Date().toISOString(),
    }

    state.bookings = [booking, ...state.bookings].slice(0, 20)
    persistBookings(state.bookings)
    state.confirmation = booking
    scrollToTop()
    return booking
  },

  startNewBooking() {
    state.confirmation = null
    state.movieId = null
    state.theatreId = null
    state.show = null
    state.seats = []
    state.customer = { name: '', email: '', phone: '' }
    state.payment = 'upi'
    state.step = 1
    scrollToTop()
  },

  clearHistory() {
    state.bookings = []
    persistBookings([])
  },
}

export default booking
