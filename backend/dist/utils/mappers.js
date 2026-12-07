"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dateOnly = dateOnly;
exports.movieDto = movieDto;
exports.cityDto = cityDto;
exports.theatreDto = theatreDto;
exports.showDto = showDto;
exports.showSeatDto = showSeatDto;
exports.seatSummary = seatSummary;
exports.bookingDto = bookingDto;
exports.paymentDto = paymentDto;
const calculatePrice_1 = require("./calculatePrice");
const FALLBACK_POSTER = {
    colors: ['#111827', '#1f2937', '#030712'],
    glow: '#64748b',
    motif: 'grid',
    accent: '#cbd5e1',
    tagline: 'Now playing at NEXTROW',
};
function dateOnly(value) {
    return value.toISOString().slice(0, 10);
}
function movieDto(movie) {
    const poster = movie.posterTheme ?? FALLBACK_POSTER;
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
function cityDto(city) {
    return {
        id: city.id,
        name: city.name,
        state: city.state,
        isActive: city.isActive,
        theatreCount: city._count?.theatres ?? undefined,
    };
}
function theatreDto(theatre) {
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
function availabilityLabel(occupancy) {
    if (occupancy >= 0.82)
        return 'Almost full';
    if (occupancy >= 0.6)
        return 'Filling fast';
    return 'Available';
}
function availabilityKey(occupancy) {
    if (occupancy >= 0.82)
        return 'almost-full';
    if (occupancy >= 0.6)
        return 'filling';
    return 'available';
}
function showDto(show, availability) {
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
        silverPrice: (0, calculatePrice_1.paiseToRupees)(show.silverPrice),
        goldPrice: (0, calculatePrice_1.paiseToRupees)(show.goldPrice),
        platinumPrice: (0, calculatePrice_1.paiseToRupees)(show.platinumPrice),
        silverPricePaise: show.silverPrice,
        goldPricePaise: show.goldPrice,
        platinumPricePaise: show.platinumPrice,
        prices: {
            silver: (0, calculatePrice_1.paiseToRupees)(show.silverPrice),
            gold: (0, calculatePrice_1.paiseToRupees)(show.goldPrice),
            platinum: (0, calculatePrice_1.paiseToRupees)(show.platinumPrice),
        },
        // Compatibility values for the existing NEXTROW showtime chips.
        price: (0, calculatePrice_1.paiseToRupees)(show.silverPrice),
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
function showSeatDto(showSeat, show, viewerId) {
    const price = (0, calculatePrice_1.priceForCategory)(show, showSeat.seat.category);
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
        price: (0, calculatePrice_1.paiseToRupees)(price),
        pricePaise: price,
        lockedUntil: showSeat.lockedUntil,
        lockedByMe: Boolean(viewerId && showSeat.lockedBy === viewerId),
    };
}
function seatSummary(seats) {
    return {
        total: seats.length,
        available: seats.filter((seat) => seat.status === 'AVAILABLE').length,
        locked: seats.filter((seat) => seat.status === 'LOCKED').length,
        booked: seats.filter((seat) => seat.status === 'BOOKED').length,
    };
}
function bookingDto(booking) {
    const seats = booking.seats.map((bookingSeat) => ({
        id: `${bookingSeat.seat.rowLabel}${bookingSeat.seat.seatNumber}`,
        seatId: bookingSeat.seat.id,
        row: bookingSeat.seat.rowLabel,
        number: bookingSeat.seat.seatNumber,
        category: bookingSeat.seatCategory,
        price: (0, calculatePrice_1.paiseToRupees)(bookingSeat.seatPrice),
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
        subtotal: (0, calculatePrice_1.paiseToRupees)(booking.ticketAmount),
        ticketAmount: (0, calculatePrice_1.paiseToRupees)(booking.ticketAmount),
        convenienceFee: (0, calculatePrice_1.paiseToRupees)(booking.convenienceFee),
        gstAmount: (0, calculatePrice_1.paiseToRupees)(booking.gstAmount),
        total: (0, calculatePrice_1.paiseToRupees)(booking.totalAmount),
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
            amount: (0, calculatePrice_1.paiseToRupees)(payment.amount),
            amountPaise: payment.amount,
            createdAt: payment.createdAt,
        })),
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
    };
}
function paymentDto(payment) {
    return {
        id: payment.id,
        bookingId: payment.bookingId,
        gateway: payment.paymentGateway,
        orderId: payment.gatewayOrderId,
        paymentId: payment.gatewayPaymentId,
        amount: (0, calculatePrice_1.paiseToRupees)(payment.amount),
        amountPaise: payment.amount,
        currency: 'INR',
        status: payment.status,
        method: payment.paymentMethod,
        createdAt: payment.createdAt,
    };
}
//# sourceMappingURL=mappers.js.map