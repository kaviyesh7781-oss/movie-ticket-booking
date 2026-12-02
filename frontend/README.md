# NEXTROW — Movie Ticket Booking Frontend

A Vue 3 + Vite movie booking experience built around four views:

1. **Movie listing** (`src/views/MovieListingView.vue`) — poster art, titles, languages, ratings and city / date / genre filters plus search.
2. **Theatre & showtime selector** (`src/views/TheatreShowtimeView.vue`) — theatres in the selected city, amenities, formats and clickable 12-hour showtime chips with availability.
3. **Interactive seat map** (`src/views/SeatMapView.vue`) — rows A–H, seats 1–12 with an aisle, colour-coded Available / Selected / Booked seats, three price tiers, a 10-seat limit and a live total.
4. **Booking summary & checkout** (`src/views/BookingSummaryView.vue`) — order recap (movie, theatre, showtime, seats), contact form with validation, payment method selection, convenience fee and total. Confirming produces a printable e-ticket (`BookingSuccessView.vue`).

## Run

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle in dist/
npm run preview
```

## Structure

```
src/
  App.vue                  # shell + step switching (1–4) with transitions
  assets/base.css          # design tokens, layout and responsive styles
  components/              # header, stepper, filters, poster art, seat summary, toast
  data/catalog.js          # mock movies, cities/theatres, showtimes and seat data
  stores/booking.js        # reactive booking flow state + localStorage bookings
  utils/                   # currency/date/time formatting helpers
  views/                   # the four main views + confirmation ticket
```

## Notes

- State is held in a single reactive store (`stores/booking.js`); no router dependency is required. The session walks through steps 1 → 4, and the header stepper allows going back.
- Showtimes and booked seats are generated deterministically from the show ID, so a given show looks the same on every visit. Confirmed bookings are saved to `localStorage` and stay booked for that show in the same browser.
- All catalogue access goes through `data/catalog.js`, so the mock functions (`getShowtimes`, `getBookedSeatIds`, etc.) can be replaced with calls to the Express backend later.
- Checkout is a demo: no real payment is processed. The layout is responsive down to small phones, supports keyboard focus, reduced motion, and a print stylesheet for the e-ticket.
