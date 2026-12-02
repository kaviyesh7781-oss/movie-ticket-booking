/**
 * Demo catalogue.
 *
 * Everything the booking flow needs lives here so the UI can later be pointed
 * at the Express backend by replacing these functions with API calls.
 */

export const CITIES = [
  {
    id: 'mumbai',
    name: 'Mumbai',
    theatres: [
      {
        id: 'mum-pvr-juhu',
        name: 'PVR ICON',
        area: 'Juhu',
        distanceKm: 2.4,
        basePrice: 320,
        amenities: ['M-Ticket', 'F&B', 'Recliner'],
        slots: ['09:40', '12:35', '15:50', '19:10', '22:25'],
      },
      {
        id: 'mum-inox-lower-parel',
        name: 'INOX Megaplex',
        area: 'Lower Parel',
        distanceKm: 5.1,
        basePrice: 360,
        amenities: ['IMAX', 'Dolby Atmos', 'M-Ticket'],
        slots: ['10:10', '13:20', '16:30', '19:40', '22:50'],
      },
      {
        id: 'mum-cinepolis-andheri',
        name: 'Cinepolis Fun Republic',
        area: 'Andheri West',
        distanceKm: 7.8,
        basePrice: 270,
        amenities: ['F&B', 'Recliner', 'Parking'],
        slots: ['11:00', '14:15', '17:30', '20:45'],
      },
      {
        id: 'mum-maison-bkc',
        name: 'Maison PVR',
        area: 'BKC',
        distanceKm: 9.2,
        basePrice: 420,
        amenities: ['Luxury', 'Butler Service', 'Valet'],
        slots: ['12:00', '15:30', '19:00', '22:10'],
      },
    ],
  },
  {
    id: 'delhi',
    name: 'Delhi NCR',
    theatres: [
      {
        id: 'del-pvr-saket',
        name: 'PVR Select Citywalk',
        area: 'Saket',
        distanceKm: 3.2,
        basePrice: 340,
        amenities: ['M-Ticket', 'F&B', 'Dolby Atmos'],
        slots: ['09:50', '12:45', '16:00', '19:20', '22:30'],
      },
      {
        id: 'del-inox-cyberhub',
        name: 'INOX Cyber Hub',
        area: 'Gurugram',
        distanceKm: 6.4,
        basePrice: 310,
        amenities: ['IMAX', 'M-Ticket', 'Parking'],
        slots: ['10:30', '13:40', '16:50', '20:00', '23:00'],
      },
      {
        id: 'del-pvr-plaza',
        name: 'PVR Plaza',
        area: 'Connaught Place',
        distanceKm: 8.0,
        basePrice: 290,
        amenities: ['M-Ticket', 'F&B'],
        slots: ['11:10', '14:20', '17:35', '20:50'],
      },
      {
        id: 'del-dt-star',
        name: 'DT Star Cinemas',
        area: 'Vasant Kunj',
        distanceKm: 11.5,
        basePrice: 250,
        amenities: ['Recliner', 'Food Court', 'Parking'],
        slots: ['10:05', '13:15', '16:25', '19:35', '22:40'],
      },
    ],
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    theatres: [
      {
        id: 'blr-pvr-orion',
        name: 'PVR Orion',
        area: 'Rajajinagar',
        distanceKm: 2.9,
        basePrice: 300,
        amenities: ['M-Ticket', 'F&B', 'Recliner'],
        slots: ['09:45', '12:50', '16:05', '19:15', '22:20'],
      },
      {
        id: 'blr-inox-garuda',
        name: 'INOX Garuda Mall',
        area: 'Magrath Road',
        distanceKm: 4.6,
        basePrice: 330,
        amenities: ['Dolby Atmos', 'M-Ticket', 'Parking'],
        slots: ['10:20', '13:30', '16:40', '19:50', '23:00'],
      },
      {
        id: 'blr-cinepolis-royal',
        name: 'Cinepolis Royal Meenakshi',
        area: 'Bannerghatta Road',
        distanceKm: 9.3,
        basePrice: 260,
        amenities: ['F&B', 'Recliner', 'Parking'],
        slots: ['11:05', '14:10', '17:20', '20:30'],
      },
      {
        id: 'blr-pvr-phoenix',
        name: 'PVR Phoenix Marketcity',
        area: 'Whitefield',
        distanceKm: 13.1,
        basePrice: 380,
        amenities: ['IMAX', 'Luxury', 'Valet'],
        slots: ['12:10', '15:25', '18:40', '21:50'],
      },
    ],
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    theatres: [
      {
        id: 'hyd-amb-inorbit',
        name: 'AMB Cinemas',
        area: 'Gachibowli',
        distanceKm: 3.8,
        basePrice: 350,
        amenities: ['IMAX', 'Dolby Atmos', 'M-Ticket'],
        slots: ['09:30', '12:40', '15:55', '19:05', '22:15'],
      },
      {
        id: 'hyd-pvr-forum',
        name: 'PVR Forum Mall',
        area: 'Kukatpally',
        distanceKm: 6.7,
        basePrice: 290,
        amenities: ['M-Ticket', 'F&B', 'Recliner'],
        slots: ['10:15', '13:25', '16:35', '19:45', '22:55'],
      },
      {
        id: 'hyd-inox-gvk',
        name: 'INOX GVK One',
        area: 'Banjara Hills',
        distanceKm: 8.4,
        basePrice: 310,
        amenities: ['Dolby Atmos', 'Parking'],
        slots: ['11:15', '14:25', '17:40', '20:50'],
      },
      {
        id: 'hyd-aaa-jubilee',
        name: 'AAA Cinemas',
        area: 'Jubilee Hills',
        distanceKm: 10.2,
        basePrice: 240,
        amenities: ['F&B', 'Food Court'],
        slots: ['10:45', '13:55', '17:10', '20:20'],
      },
    ],
  },
  {
    id: 'pune',
    name: 'Pune',
    theatres: [
      {
        id: 'pun-pvr-pavillion',
        name: 'PVR Pavillion',
        area: 'Senapati Bapat Road',
        distanceKm: 2.2,
        basePrice: 300,
        amenities: ['M-Ticket', 'F&B', 'Recliner'],
        slots: ['09:55', '13:05', '16:20', '19:30', '22:35'],
      },
      {
        id: 'pun-inox-bund',
        name: 'INOX Bund Garden',
        area: 'Bund Garden Road',
        distanceKm: 4.9,
        basePrice: 270,
        amenities: ['M-Ticket', 'Parking'],
        slots: ['10:35', '13:45', '16:55', '20:05'],
      },
      {
        id: 'pun-cinepolis-westend',
        name: 'Cinepolis Westend',
        area: 'Aundh',
        distanceKm: 7.3,
        basePrice: 320,
        amenities: ['Dolby Atmos', 'F&B', 'Recliner'],
        slots: ['11:25', '14:35', '17:45', '20:55'],
      },
      {
        id: 'pun-pvr-icon',
        name: 'PVR ICON',
        area: 'Kharadi',
        distanceKm: 12.0,
        basePrice: 380,
        amenities: ['Luxury', 'Butler Service', 'Valet'],
        slots: ['12:20', '15:40', '18:50', '22:00'],
      },
    ],
  },
  {
    id: 'chennai',
    name: 'Chennai',
    theatres: [
      {
        id: 'che-pvr-vr',
        name: 'PVR VR Chennai',
        area: 'Anna Nagar',
        distanceKm: 3.1,
        basePrice: 330,
        amenities: ['IMAX', 'M-Ticket', 'F&B'],
        slots: ['09:35', '12:45', '16:00', '19:10', '22:20'],
      },
      {
        id: 'che-inox-marina',
        name: 'INOX Marina',
        area: 'Marina Beach',
        distanceKm: 5.8,
        basePrice: 280,
        amenities: ['M-Ticket', 'Parking'],
        slots: ['10:25', '13:35', '16:45', '19:55'],
      },
      {
        id: 'che-sathyam',
        name: 'Sathyam Cinemas',
        area: 'Royapettah',
        distanceKm: 7.6,
        basePrice: 260,
        amenities: ['Dolby Atmos', 'Food Court', 'Recliner'],
        slots: ['11:30', '14:40', '17:50', '21:00'],
      },
      {
        id: 'che-luxe',
        name: 'Luxe Cinemas',
        area: 'Velachery',
        distanceKm: 10.4,
        basePrice: 390,
        amenities: ['Luxury', 'Butler Service', 'Valet'],
        slots: ['12:15', '15:35', '18:45', '21:55'],
      },
    ],
  },
]

export const MOVIES = [
  {
    id: 'neon-requiem',
    title: 'Neon Requiem',
    genres: ['Sci-Fi', 'Thriller'],
    languages: ['English', 'Hindi'],
    formats: ['2D', 'IMAX 2D'],
    rating: 8.7,
    votes: '48.2K',
    certificate: 'UA',
    duration: 128,
    releaseDate: '2026-11-20',
    director: 'Ava Kessler',
    cast: ['Mira Voss', 'Daniel Cho', 'Ravi Menon'],
    synopsis:
      'A memory detective chases a ghost through the neon underbelly of a city that rewrites its own past every night.',
    poster: {
      colors: ['#061226', '#0b2f5c', '#03060f'],
      glow: '#3b82f6',
      motif: 'grid',
      accent: '#7dd3fc',
      tagline: 'Every light leaves a shadow',
    },
  },
  {
    id: 'the-last-monsoon',
    title: 'The Last Monsoon',
    genres: ['Drama', 'Romance'],
    languages: ['Hindi', 'Marathi'],
    formats: ['2D'],
    rating: 8.2,
    votes: '31.7K',
    certificate: 'U',
    duration: 132,
    releaseDate: '2026-11-27',
    director: 'Ira Deshmukh',
    cast: ['Nikhil Rao', 'Anaya Iyer', 'Rukmini Kale'],
    synopsis:
      'Two strangers share one umbrella through the final rains of the season, and a city slowly learns how to say goodbye.',
    poster: {
      colors: ['#052420', '#0a3f36', '#020b0a'],
      glow: '#f59e0b',
      motif: 'rain',
      accent: '#fcd34d',
      tagline: 'Some goodbyes take a season',
    },
  },
  {
    id: 'kaala-dhanush',
    title: 'Kaala Dhanush',
    genres: ['Action', 'Thriller'],
    languages: ['Hindi', 'Tamil'],
    formats: ['2D', 'IMAX 2D'],
    rating: 8.9,
    votes: '96.4K',
    certificate: 'A',
    duration: 146,
    releaseDate: '2026-11-21',
    director: 'Vikram Shetty',
    cast: ['Arjun Malhotra', 'Tara Nair', 'Kabir Shaikh'],
    synopsis:
      'A retired marksman is pulled back into the crosshairs when a ghost from his past resurfaces with a list of names.',
    poster: {
      colors: ['#1a0507', '#520b12', '#0a0203'],
      glow: '#ef4444',
      motif: 'arrow',
      accent: '#fca5a5',
      tagline: 'One shot. No second chances.',
    },
  },
  {
    id: 'orbit-7',
    title: 'Orbit 7',
    genres: ['Sci-Fi', 'Adventure'],
    languages: ['English', 'Hindi'],
    formats: ['IMAX 2D', '4DX'],
    rating: 8.4,
    votes: '19.8K',
    certificate: 'UA',
    duration: 121,
    releaseDate: '2026-12-04',
    director: 'Noah Lindqvist',
    cast: ['Elena Park', 'Marcus Reed', 'Aarav Shah'],
    synopsis:
      'Seven astronauts, one failing station and a signal from the far side of the sun that should not exist.',
    poster: {
      colors: ['#120a2b', '#2b1466', '#05030f'],
      glow: '#8b5cf6',
      motif: 'orbit',
      accent: '#c4b5fd',
      tagline: 'Some signals should stay lost',
    },
  },
  {
    id: 'chai-and-chaos',
    title: 'Chai & Chaos',
    genres: ['Comedy', 'Romance'],
    languages: ['Hindi'],
    formats: ['2D'],
    rating: 7.8,
    votes: '22.3K',
    certificate: 'UA',
    duration: 118,
    releaseDate: '2026-11-14',
    director: 'Sana Qureshi',
    cast: ['Rhea Kapoor', 'Vivaan Anand', 'Farah Khan'],
    synopsis:
      'A tea stall, two warring families and a wedding planner who accidentally books the same venue twice.',
    poster: {
      colors: ['#2a1305', '#7a3208', '#120702'],
      glow: '#f59e0b',
      motif: 'sun',
      accent: '#fbbf24',
      tagline: 'One cup. Total havoc.',
    },
  },
  {
    id: 'silent-frequency',
    title: 'Silent Frequency',
    genres: ['Thriller', 'Mystery'],
    languages: ['English'],
    formats: ['2D', 'Dolby Atmos'],
    rating: 8.1,
    votes: '27.9K',
    certificate: 'UA',
    duration: 109,
    releaseDate: '2026-11-07',
    director: 'Jonas Meyer',
    cast: ['Clara Reid', 'Ethan Huntley', 'Nia Okafor'],
    synopsis:
      'A late-night radio host receives a call from a listener who has been dead for exactly one year.',
    poster: {
      colors: ['#041a1d', '#0a3b40', '#010809'],
      glow: '#14b8a6',
      motif: 'wave',
      accent: '#5eead4',
      tagline: 'Do not answer after midnight',
    },
  },
  {
    id: 'paper-kingdoms',
    title: 'Paper Kingdoms',
    genres: ['Animation', 'Adventure'],
    languages: ['English', 'Hindi'],
    formats: ['2D', '3D'],
    rating: 8.5,
    votes: '54.1K',
    certificate: 'U',
    duration: 102,
    releaseDate: '2026-11-28',
    director: 'Maya Chen',
    cast: ['Leo Bennett', 'Suki Tanaka', 'Omar Aziz'],
    synopsis:
      'A young origami artist folds a kingdom to life, only to discover its paper citizens are folding back.',
    poster: {
      colors: ['#0b1f10', '#174a25', '#030a04'],
      glow: '#22c55e',
      motif: 'paper',
      accent: '#fde047',
      tagline: 'Fold a world. Wake it up.',
    },
  },
  {
    id: 'midnight-local',
    title: 'Midnight Local',
    genres: ['Thriller', 'Drama'],
    languages: ['Hindi', 'Marathi'],
    formats: ['2D'],
    rating: 7.9,
    votes: '16.5K',
    certificate: 'UA',
    duration: 115,
    releaseDate: '2026-11-25',
    director: 'Omkar Patil',
    cast: ['Siddharth Joshi', 'Meera Gokhale', 'Faiz Ansari'],
    synopsis:
      'The last local train of the night leaves with one extra passenger, and nobody remembers them boarding.',
    poster: {
      colors: ['#14061c', '#3b0c52', '#050208'],
      glow: '#a855f7',
      motif: 'train',
      accent: '#e9d5ff',
      tagline: 'The last train is never empty',
    },
  },
]

export const GENRES = [...new Set(MOVIES.flatMap((movie) => movie.genres))].sort()

/** Rows and seat layout. */
export const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
export const SEATS_PER_ROW = 12
export const AISLE_AFTER = 6
export const MAX_SEATS_PER_BOOKING = 10
export const CONVENIENCE_FEE_PER_SEAT = 30

/** Row bands, from the screen (A) to the back (H). */
export const SEAT_TIERS = [
  { key: 'recliner', label: 'Recliner', rows: ['A', 'B'], premium: 150 },
  { key: 'prime', label: 'Prime', rows: ['C', 'D'], premium: 70 },
  { key: 'classic', label: 'Classic', rows: ['E', 'F', 'G', 'H'], premium: 0 },
]

/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

export function getMovieById(movieId) {
  return MOVIES.find((movie) => movie.id === movieId) ?? null
}

export function getCityById(cityId) {
  return CITIES.find((city) => city.id === cityId) ?? CITIES[0]
}

export function getTheatreById(cityId, theatreId) {
  return getCityById(cityId).theatres.find((theatre) => theatre.id === theatreId) ?? null
}

export function isReleased(movie, dateISO) {
  return Boolean(movie) && movie.releaseDate <= dateISO
}

export function comingSoon(dateISO) {
  return MOVIES.filter((movie) => movie.releaseDate > dateISO).sort((a, b) =>
    a.releaseDate.localeCompare(b.releaseDate),
  )
}

export function seatTierForRow(row) {
  return SEAT_TIERS.find((tier) => tier.rows.includes(row)) ?? SEAT_TIERS[SEAT_TIERS.length - 1]
}

export function seatPriceForRow(basePrice, row) {
  return basePrice + seatTierForRow(row).premium
}

/** Price list for the legend, in layout order. */
export function seatTiersFor(basePrice) {
  return SEAT_TIERS.map((tier) => ({ ...tier, price: basePrice + tier.premium }))
}

/* ------------------------------------------------------------------ */
/* Showtimes                                                           */
/* ------------------------------------------------------------------ */

function hashString(input) {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** Small deterministic PRNG so every show looks the same on every visit. */
function seededRandom(seed) {
  let state = hashString(seed) || 1
  return function random() {
    state += 0x6d2b79f5
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function availabilityFor(occupancy) {
  if (occupancy >= 0.82) return { key: 'almost-full', label: 'Almost full' }
  if (occupancy >= 0.6) return { key: 'filling', label: 'Filling fast' }
  return { key: 'available', label: 'Available' }
}

/**
 * Theatres in a city that are showing a movie on a date, each with its shows.
 * Times are stored as 24h strings and rendered through formatTime().
 */
export function getShowtimes(movieId, cityId, dateISO) {
  const movie = getMovieById(movieId)
  if (!movie || !dateISO || !isReleased(movie, dateISO)) return []

  return getCityById(cityId)
    .theatres.map((theatre) => {
      const shows = theatre.slots.map((time, index) => {
        const random = seededRandom(`${movieId}|${theatre.id}|${dateISO}|${time}`)
        const occupancy = Math.min(0.95, 0.14 + random() * 0.76)
        const price =
          theatre.basePrice +
          (index >= 3 ? 40 : 0) +
          Math.round((random() * 40) / 10) * 10
        const language = movie.languages[index % movie.languages.length]
        const format = movie.formats[index % movie.formats.length]
        const availability = availabilityFor(occupancy)

        return {
          id: `${movieId}__${theatre.id}__${dateISO}__${time.replace(':', '')}`,
          time,
          format,
          language,
          price,
          occupancy,
          availability: availability.key,
          availabilityLabel: availability.label,
        }
      })

      return { ...theatre, shows }
    })
    .filter((theatre) => theatre.shows.length > 0)
}

/** Group shows as "English · IMAX 2D" so the UI can render tidy rows. */
export function groupShowsByFormat(shows = []) {
  const groups = new Map()
  for (const show of shows) {
    const key = `${show.language} · ${show.format}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(show)
  }
  return [...groups.entries()].map(([label, items]) => ({ label, shows: items }))
}

/* ------------------------------------------------------------------ */
/* Seats                                                               */
/* ------------------------------------------------------------------ */

/**
 * Deterministic booked seats for a show. `extraSeatIds` lets confirmed
 * bookings from this browser stay booked after a refresh.
 */
export function getBookedSeatIds(show, extraSeatIds = []) {
  if (!show) return new Set(extraSeatIds)
  const random = seededRandom(`seats|${show.id}`)
  const density = Math.min(0.6, 0.14 + (show.occupancy ?? 0.3) * 0.55)
  const booked = new Set(extraSeatIds)

  for (const row of SEAT_ROWS) {
    for (let number = 1; number <= SEATS_PER_ROW; number += 1) {
      if (random() < density) booked.add(`${row}${number}`)
    }
  }

  return booked
}

export function makeSeat(row, number, basePrice) {
  const tier = seatTierForRow(row)
  return {
    id: `${row}${number}`,
    row,
    number,
    tier: tier.key,
    tierLabel: tier.label,
    price: basePrice + tier.premium,
  }
}
