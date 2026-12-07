const FALLBACK_POSTER = {
  colors: ['#111827', '#1f2937', '#030712'],
  glow: '#64748b',
  motif: 'grid',
  accent: '#cbd5e1',
  tagline: 'Now playing at NEXTROW',
}

export function adaptMovie(movie) {
  if (!movie) return null
  return {
    ...movie,
    poster: movie.poster || FALLBACK_POSTER,
    genres: movie.genres || movie.genre || [],
    languages: movie.languages || movie.language || [],
    synopsis: movie.synopsis || movie.description || '',
    formats: movie.formats?.length ? movie.formats : ['2D'],
    cast: movie.cast || [],
    votes: movie.votes || '0',
  }
}

export function adaptTheatre(theatre) {
  if (!theatre) return null
  return {
    ...theatre,
    area: theatre.area || theatre.address || theatre.cityName || '',
    amenities: theatre.amenities || theatre.facilities || [],
    distanceKm: theatre.distanceKm ?? 0,
  }
}

export function adaptShow(show) {
  if (!show) return null
  return {
    ...show,
    time: show.startTime || show.time,
    format: show.format || show.movie?.formats?.[0] || '2D',
    language: show.language || show.movie?.languages?.[0] || 'English',
    price: show.price ?? show.silverPrice ?? 0,
    movie: adaptMovie(show.movie),
    theatre: adaptTheatre(show.theatre),
  }
}

/** Group the flat /shows response into the theatre cards the UI expects. */
export function groupShowsByTheatre(shows = []) {
  const map = new Map()
  for (const raw of shows) {
    const show = adaptShow(raw)
    const theatre = adaptTheatre(show.theatre)
    if (!theatre) continue
    if (!map.has(theatre.id)) map.set(theatre.id, { ...theatre, shows: [] })
    map.get(theatre.id).shows.push(show)
  }
  return [...map.values()].sort(
    (a, b) => a.distanceKm - b.distanceKm || a.name.localeCompare(b.name),
  )
}

/** Group a theatre's shows by format for the showtime chips. */
export function groupShowsByFormat(shows = []) {
  const map = new Map()
  for (const show of shows) {
    const label = show.format || '2D'
    if (!map.has(label)) map.set(label, { label, shows: [] })
    map.get(label).shows.push(show)
  }
  return [...map.values()]
}

export function adaptSeat(seat) {
  const tier = String(seat.category || 'SILVER').toLowerCase()
  return {
    ...seat,
    id: seat.label,
    row: seat.row,
    number: seat.number,
    tier,
    tierLabel: titleCase(seat.category || 'Silver'),
    price: seat.price,
    status: seat.status,
    lockedByMe: Boolean(seat.lockedByMe),
    lockedUntil: seat.lockedUntil,
  }
}

function titleCase(value) {
  return String(value)
    .toLowerCase()
    .replace(/(^|[\s-])([a-z])/g, (_, prefix, char) => `${prefix}${char.toUpperCase()}`)
}

export function mapBooking(booking, { user, ticket, customer, paymentMethod } = {}) {
  if (!booking) return null
  const show = booking.show || {}
  const movie = adaptMovie(show.movie)
  const theatre = adaptTheatre(show.theatre)
  const contact = customer || {
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
  }

  return {
    // Existing views use `id` as the human booking code.
    id: booking.bookingReference,
    backendId: booking.bookingId ?? booking.id,
    movieId: movie?.id ?? show.movieId,
    movie,
    movieTitle: movie?.title ?? 'Movie',
    theatreId: theatre?.id,
    theatreName: theatre?.name ?? 'Theatre',
    theatreArea: theatre?.area ?? '',
    cityId: theatre?.cityId,
    cityName: theatre?.cityName ?? '',
    date: show.showDate,
    showId: booking.showId,
    time: show.startTime || show.time,
    format: show.format || movie?.formats?.[0] || '2D',
    language: show.language || movie?.languages?.[0] || 'English',
    seats: (booking.seats || []).map((seat) => ({
      id: seat.id,
      tier: String(seat.category || 'SILVER').toLowerCase(),
      tierLabel: titleCase(seat.category || 'Silver'),
      price: seat.price,
    })),
    subtotal: booking.subtotal,
    convenienceFee: booking.convenienceFee,
    gstAmount: booking.gstAmount,
    total: booking.total,
    amounts: booking.amounts,
    customer: contact,
    payment: paymentMethod || booking.payments?.[0]?.gateway?.toLowerCase() || 'mock',
    paymentStatus: booking.paymentStatus,
    bookingStatus: booking.bookingStatus,
    createdAt: booking.createdAt,
    qrDataUrl: ticket?.ticket?.qrDataUrl ?? ticket?.qrDataUrl ?? null,
    qrPayload: ticket?.ticket?.qrPayload ?? ticket?.qrPayload ?? null,
    raw: booking,
  }
}
