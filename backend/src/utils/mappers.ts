import type {
  Booking,
  BookingSeat,
  City,
  Movie,
  Payment,
  Screen,
  Seat,
  Show,
  ShowSeat,
  Theatre,
} from '@prisma/client';
import { paiseToRupees, priceForCategory } from './calculatePrice';

type MovieWithRelations = Movie;

const FALLBACK_POSTER = {
  colors: ['#111827', '#1f2937', '#030712'],
  glow: '#64748b',
  motif: 'grid',
  accent: '#cbd5e1',
  tagline: 'Now playing at NEXTROW',
};

export function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function movieDto(movie: MovieWithRelations) {
  const poster = (movie.posterTheme as Record<string, unknown> | null) ?? FALLBACK_POSTER;
  return {
    id: movie.id,
    title: movie.title,
    description: movie.description,
    synopsis: movie.description,
    posterUrl: movie.posterUrl,
    bannerUrl: movie.bannerUrl,
    poster,
    language: movie.language,
    languages: movie.language,
    genre: movie.genre,
    genres: movie.genre,
    formats: movie.formats,
    duration: movie.duration,
    rating: movie.rating,
    votes: movie.votes ?? '0',
    releaseDate: dateOnly(movie.releaseDate),
    certification: movie.certification,
    director: movie.director,
    cast: movie.cast,
    status: movie.status,
    isActive: movie.isActive,
    createdAt: movie.createdAt,
    updatedAt: movie.updatedAt,
  };
}

export function cityDto(city: City & { _count?: { theatres: number } }) {
  return {
    id: city.id,
    name: city.name,
    state: city.state,
    isActive: city.isActive,
    theatreCount: city._count?.theatres ?? undefined,
  };
}

type TheatreWithCity = Theatre & { city?: City; screens?: Screen[] };

export function theatreDto(theatre: TheatreWithCity) {
  return {
    id: theatre.id,
    name: theatre.name,
    address: theatre.address,
    area: theatre.area ?? theatre.address,
    distanceKm: theatre.distanceKm,
    cityId: theatre.cityId,
    cityName: theatre.city?.name,
    state: theatre.city?.state,
    facilities: theatre.facilities,
    amenities: theatre.facilities,
    totalScreens: theatre.totalScreens,
    screens: theatre.screens?.map((screen) => ({
      id: screen.id,
      screenName: screen.screenName,
      totalSeats: screen.totalSeats,
    })),
    isActive: theatre.isActive,
    createdAt: theatre.createdAt,
  };
}

type ShowFull = Show & {
  movie: Movie;
  theatre: Theatre & { city: City };
  screen: Screen;
  _count?: { showSeats: number };
};

function availabilityLabel(occupancy: number) {
  if (occupancy >= 0.82) return 'Almost full';
  if (occupancy >= 0.6) return 'Filling fast';
  return 'Available';
}

function availabilityKey(occupancy: number) {
  if (occupancy >= 0.82) return 'almost-full';
  if (occupancy >= 0.6) return 'filling';
  return 'available';
}

export function showDto(show: ShowFull, availability?: { total: number; booked: number }) {
  const total = availability?.total ?? 96;
  const booked = availability?.booked ?? 0;
  const occupancy = total > 0 ? booked / total : 0;

  return {
    id: show.id,
    movieId: show.movieId,
    theatreId: show.theatreId,
    screenId: show.screenId,
    screenName: show.screen.screenName,
    showDate: dateOnly(show.showDate),
    startTime: show.startTime,
    endTime: show.endTime,
    time: show.startTime,
    silverPrice: paiseToRupees(show.silverPrice),
    goldPrice: paiseToRupees(show.goldPrice),
    platinumPrice: paiseToRupees(show.platinumPrice),
    silverPricePaise: show.silverPrice,
    goldPricePaise: show.goldPrice,
    platinumPricePaise: show.platinumPrice,
    prices: {
      silver: paiseToRupees(show.silverPrice),
      gold: paiseToRupees(show.goldPrice),
      platinum: paiseToRupees(show.platinumPrice),
    },
    // Compatibility values for the existing NEXTROW showtime chips.
    price: paiseToRupees(show.silverPrice),
    format: show.movie.formats[0] ?? '2D',
    language: show.movie.language[0] ?? 'English',
    occupancy: Number(occupancy.toFixed(3)),
    availability: availabilityKey(occupancy),
    availabilityLabel: availabilityLabel(occupancy),
    availableSeats: Math.max(0, total - booked),
    totalSeats: total,
    status: show.status,
    movie: movieDto(show.movie),
    theatre: theatreDto(show.theatre),
    createdAt: show.createdAt,
  };
}

type ShowSeatFull = ShowSeat & { seat: Seat };

export function showSeatDto(showSeat: ShowSeatFull, show: Show, viewerId?: number) {
  const price = priceForCategory(show, showSeat.seat.category);
  return {
    // id is the ShowSeat id (unique per show); seatId is the physical seat.
    id: showSeat.id,
    showSeatId: showSeat.id,
    seatId: showSeat.seat.id,
    label: `${showSeat.seat.rowLabel}${showSeat.seat.seatNumber}`,
    row: showSeat.seat.rowLabel,
    number: showSeat.seat.seatNumber,
    category: showSeat.seat.category,
    seatType: showSeat.seat.seatType,
    status: showSeat.status,
    price: paiseToRupees(price),
    pricePaise: price,
    lockedUntil: showSeat.lockedUntil,
    lockedByMe: Boolean(viewerId && showSeat.lockedBy === viewerId),
  };
}

export function seatSummary(seats: Array<{ status: string }>) {
  return {
    total: seats.length,
    available: seats.filter((seat) => seat.status === 'AVAILABLE').length,
    locked: seats.filter((seat) => seat.status === 'LOCKED').length,
    booked: seats.filter((seat) => seat.status === 'BOOKED').length,
  };
}

type BookingFull = Booking & {
  seats: Array<BookingSeat & { seat: Seat }>;
  show: Show & {
    movie: Movie;
    theatre: Theatre & { city: City };
    screen: Screen;
  };
  payments?: Payment[];
};

export function bookingDto(booking: BookingFull) {
  const seats = booking.seats.map((bookingSeat) => ({
    id: `${bookingSeat.seat.rowLabel}${bookingSeat.seat.seatNumber}`,
    seatId: bookingSeat.seat.id,
    row: bookingSeat.seat.rowLabel,
    number: bookingSeat.seat.seatNumber,
    category: bookingSeat.seatCategory,
    price: paiseToRupees(bookingSeat.seatPrice),
    pricePaise: bookingSeat.seatPrice,
  }));

  return {
    id: booking.id,
    bookingId: booking.id,
    bookingReference: booking.bookingReference,
    userId: booking.userId,
    showId: booking.showId,
    numberOfSeats: booking.numberOfSeats,
    seats,
    seatLabels: seats.map((seat) => seat.id),
    // Amounts in paise (source of truth).
    amounts: {
      ticketAmount: booking.ticketAmount,
      convenienceFee: booking.convenienceFee,
      gstAmount: booking.gstAmount,
      totalAmount: booking.totalAmount,
    },
    // Rupee values for display.
    subtotal: paiseToRupees(booking.ticketAmount),
    ticketAmount: paiseToRupees(booking.ticketAmount),
    convenienceFee: paiseToRupees(booking.convenienceFee),
    gstAmount: paiseToRupees(booking.gstAmount),
    total: paiseToRupees(booking.totalAmount),
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,
    show: {
      id: booking.show.id,
      showDate: dateOnly(booking.show.showDate),
      startTime: booking.show.startTime,
      endTime: booking.show.endTime,
      time: booking.show.startTime,
      format: booking.show.movie.formats[0] ?? '2D',
      language: booking.show.movie.language[0] ?? 'English',
      screenName: booking.show.screen.screenName,
      theatre: theatreDto(booking.show.theatre),
      movie: movieDto(booking.show.movie),
    },
    payments: booking.payments?.map((payment) => ({
      id: payment.id,
      gateway: payment.paymentGateway,
      status: payment.status,
      amount: paiseToRupees(payment.amount),
      amountPaise: payment.amount,
      createdAt: payment.createdAt,
    })),
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

export function paymentDto(payment: Payment) {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    gateway: payment.paymentGateway,
    orderId: payment.gatewayOrderId,
    paymentId: payment.gatewayPaymentId,
    amount: paiseToRupees(payment.amount),
    amountPaise: payment.amount,
    currency: 'INR',
    status: payment.status,
    method: payment.paymentMethod,
    createdAt: payment.createdAt,
  };
}
