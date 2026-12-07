# NEXTROW — Movie Ticket Booking API

Production-shaped REST API for the NEXTROW movie-ticket-booking experience. It
powers the existing Vue 3 frontend with real movies, cities, theatres, shows,
per-show seat availability, temporary seat holds, bookings, mock/Razorpay
payments, e-tickets with QR codes and admin reporting.

- **Stack:** Node.js, Express, TypeScript, PostgreSQL, Prisma, JWT, bcrypt, Zod
- **Security:** Helmet, CORS allow-list, rate limiting, RBAC, ownership checks,
  strict validation and database-level concurrency control
- **Money:** stored and calculated in integer paise; the frontend never supplies
  or influences prices
- **Docs:** interactive OpenAPI/Swagger UI at `/api/docs`

---

## Quick start

```bash
cd backend
npm install
cp .env.example .env
# edit .env → set DATABASE_URL and JWT_SECRET
npm run prisma:generate
npm run prisma:push
npm run seed
npm run dev            # http://localhost:5000
```

Open `http://localhost:5000/api/docs` for Swagger, or
`http://localhost:5000/api/health` for a health check.

### No local PostgreSQL?

This machine may not have PostgreSQL or Docker. The repository includes an
embedded PostgreSQL helper (development only):

```bash
npm run db:start       # starts PostgreSQL on 127.0.0.1:5432
npm run db:status
npm run db:stop
```

Then use this URL in `.env`:

```dotenv
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/movie_booking?schema=public
```

In production use a normal managed PostgreSQL instance and the standard
`DATABASE_URL`; the embedded helper is not intended for deployment.

### Demo accounts (created by the seed)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@nextrow.dev` | `Admin@12345` |
| Customer | `user@nextrow.dev` | `User@12345` |

The seed creates 4 cities (Madurai, Chennai, Coimbatore, Bengaluru), 12 movies,
3+ theatres per city, multiple screens, A–H × 12 seats, six days of shows, a
few real bookings and the two accounts above. Re-running `npm run seed` wipes
and rebuilds the demo data.

---

## Environment variables

All values are validated at boot with Zod; the server refuses to start with an
invalid configuration.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | HTTP port |
| `NODE_ENV` | `development` | `development` / `test` / `production` |
| `DATABASE_URL` | — | PostgreSQL connection string |
| `JWT_SECRET` | dev fallback | **Required in production**, 32+ chars |
| `JWT_EXPIRES_IN` | `1d` | Access-token lifetime |
| `FRONTEND_URL` | `http://localhost:5173` | Default allowed CORS origin |
| `CORS_ORIGINS` | — | Comma-separated extra origins |
| `SEAT_LOCK_MINUTES` | `5` | Temporary seat-hold duration |
| `MAX_SEATS_PER_BOOKING` | `8` | Hard per-request seat limit |
| `CONVENIENCE_FEE_PER_SEAT_PAISE` | `3000` | Fee per seat (₹30) |
| `GST_PERCENT` | `18` | GST applied to the convenience fee |
| `BOOKING_PAYMENT_WINDOW_MINUTES` | `10` | Time allowed to pay for a booking |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | empty | Enables Razorpay test mode |
| `RAZORPAY_WEBHOOK_SECRET` | empty | Webhook HMAC verification |
| `PAYMENT_CURRENCY` | `INR` | Payment currency |
| `MOCK_PAYMENT_CONFIRM` | `false` | Reserved mock-provider switch |

Copy `.env.example` and fill in the values. Never commit `.env`.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start with `tsx watch` |
| `npm run build` | Compile to `dist/` (src only) |
| `npm start` | Run the compiled server |
| `npm run typecheck` | Type-check all TypeScript, including tests |
| `npm test` | Run the Vitest + Supertest suite |
| `npm run seed` | Reset and seed development data |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:push` | Push schema to the database (no migration files) |
| `npm run prisma:migrate` | Create/apply a development migration |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run db:start` / `db:stop` / `db:status` | Embedded PostgreSQL helper |

Tests use a **separate** database (`movie_booking_test`) so development data is
never touched. The suite starts the embedded database if necessary, pushes the
schema, and truncates the test database before running.

---

## API overview

Base URL: `http://localhost:5000/api`

All successful responses use:

```json
{ "success": true, "message": "...", "data": {}, "pagination": { "page": 1, "limit": 10, "total": 24, "totalPages": 3 } }
```

Errors use proper HTTP status codes:

```json
{ "success": false, "message": "Some of the requested seats are no longer available.", "errorCode": "SEATS_UNAVAILABLE", "details": [] }
```

`details` is only included outside production.

### Health / docs

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/api/health` | — |
| GET | `/api/docs` | — (Swagger UI) |
| GET | `/api/openapi.json` | — |

### Auth & users

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | — | Name, email, phone, strong password |
| POST | `/api/auth/login` | — | Returns user + JWT |
| GET | `/api/auth/me` | User | Profile + booking count |
| PATCH | `/api/auth/me` | User | Update name/phone |
| PATCH | `/api/auth/password` | User | Revokes existing tokens |
| POST | `/api/auth/logout` | User | Revokes existing tokens |
| GET | `/api/users/me` | User | Same profile |
| PATCH | `/api/users/me` | User | Same profile update |
| PATCH | `/api/users/me/password` | User | Same password change |

### Catalogue

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/cities` | Active cities with theatre counts |
| GET | `/api/movies` | `page`, `limit`, `search`/`query`, `genre`, `language`, `status`, `cityId` |
| GET | `/api/movies/now-showing` | `cityId` optional |
| GET | `/api/movies/coming-soon` | |
| GET | `/api/movies/search?query=...` | Title/description search |
| GET | `/api/movies/:id` | |
| GET | `/api/theatres` | `cityId`, `movieId`, `date` |
| GET | `/api/theatres/:id` | Screens + upcoming shows |
| GET | `/api/shows` | `movieId`, `cityId`, `theatreId`, `date` (defaults today) |
| GET | `/api/shows/:id` | Show + availability |
| GET | `/api/shows/:id/seats` | Seat map (optional JWT marks your own holds) |

### Seat locks

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/api/shows/:showId/seats/lock` | User | Body `{ "seatIds": [1, 2] }`, max 8 |
| DELETE | `/api/shows/:showId/seats/lock` | User | Releases the caller's holds for that show |

A user has at most one active hold set per show; selecting new seats releases
the previous set. Holds last `SEAT_LOCK_MINUTES`.

### Bookings

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/api/bookings` | User | `{ "showId": 1, "seatIds": [1, 2] }` — seats must be locked by the caller |
| GET | `/api/bookings` | User | Paginated (`page`, `limit`) |
| GET | `/api/bookings/:id` | Owner/Admin | |
| POST | `/api/bookings/:id/cancel` | Owner/Admin | Refund metadata for paid bookings; 2-hour window for customers |
| GET | `/api/bookings/:id/ticket` | Owner/Admin | Confirmed bookings only; returns QR image + signed payload |

### Payments

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/api/payments/create-order` | User | `{ "bookingId": 1 }`; reuses an open order |
| POST | `/api/payments/verify` | User | Verifies order, amount, signature/provider state, then confirms |
| GET | `/api/payments/:id/status` | Owner/Admin | |
| POST | `/api/payments/webhook` | Signature | Raw-body Razorpay webhook; requires `RAZORPAY_WEBHOOK_SECRET` |

Without Razorpay credentials the API uses a **mock provider**. The mock still
validates the server-side order and amount, so a client cannot simply claim
success. With test credentials configured, orders are created through Razorpay
and the payment signature is checked with HMAC-SHA256 before confirmation.

### Admin (`ADMIN` role only)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/admin/dashboard` | Counts, revenue, tickets sold, recent bookings |
| POST | `/api/admin/movies` | Create movie |
| PUT | `/api/admin/movies/:id` | Update movie |
| DELETE | `/api/admin/movies/:id` | Soft-deactivate (history preserved) |
| POST | `/api/admin/theatres` | Create theatre + screens + seat layout |
| POST | `/api/admin/shows` | Schedule a show and generate show seats |
| PUT | `/api/admin/shows/:id` | Update/cancel a show |
| GET | `/api/admin/bookings` | Filter by status, paymentStatus, userId |
| GET | `/api/admin/bookings/:id` | Any booking |

---

## How the booking flow works

1. `GET /api/shows/:id/seats` returns every seat with price and status
   (`AVAILABLE`, `LOCKED`, `BOOKED`) plus the viewer's own holds.
2. `POST /api/shows/:id/seats/lock` holds up to 8 seats for 5 minutes. A
   PostgreSQL row lock on the show serialises competing requests, so two users
   can never both pass the availability check for the same seat.
3. `POST /api/bookings` converts the caller's holds into a `PENDING` booking and
   extends the hold to the payment window. Prices and totals are recalculated
   from the database.
4. `POST /api/payments/create-order` creates a mock/Razorpay order for the
   server-calculated total.
5. `POST /api/payments/verify` verifies the order, amount and gateway
   signature/state, marks the seats `BOOKED`, and confirms the booking.
6. `GET /api/bookings/:id/ticket` returns a QR code whose payload is only a
   signed booking reference — no name, email, phone or payment data.

Expired holds and unpaid pending bookings are released lazily when seat maps
and bookings are read, so abandoned checkouts do not block seats forever.

### Price calculation

```
ticketAmount    = Σ seat price (paise, from the show + seat category)
convenienceFee  = fee per seat × number of seats
gstAmount       = round(convenienceFee × GST% / 100)
totalAmount     = ticketAmount + convenienceFee + gstAmount
```

Seat categories are `PLATINUM` (rows A–B), `GOLD` (rows C–D) and `SILVER`
(rows E–H). Amounts are returned both in paise (`amounts`, `pricePaise`) and
rupees for display (`total`, `price`).

---

## Project structure

```
backend/
  prisma/
    schema.prisma        # models, enums, indexes and relations
    seed.ts              # demo data (cities, movies, theatres, seats, shows, bookings)
  scripts/
    db.ts                # embedded PostgreSQL start/stop/status helper
  src/
    app.ts               # Express app: Helmet, CORS, rate limits, Swagger, routes
    server.ts            # bootstrap + graceful shutdown
    config/              # env validation, Prisma client
    routes/              # auth, movies, cities, theatres, shows, bookings, payments, users, admin
    controllers/         # thin HTTP adapters
    services/            # business logic (locking, booking, payment, admin, catalogue)
    middleware/          # JWT auth/RBAC, Zod validation, error handling
    validators/          # Zod request schemas
    utils/               # pricing, DTO mappers, dates, seat layout, maintenance
    docs/openapi.ts      # hand-written OpenAPI 3 document
  tests/                 # Vitest + Supertest integration suite
```

Each layer has one job: routes wire HTTP to controllers, controllers validate
and delegate, services own business rules and transactions, Prisma owns data
access.

---

## Security notes

- Passwords hashed with bcrypt (12 rounds) and never returned.
- JWT access tokens contain `sub`, `role`, `tokenVersion` and `jti`;
  logout/password change increments `tokenVersion` to revoke old tokens.
- Role checks (`authenticate`, `requireAdmin`) and per-resource ownership checks
  for bookings, tickets and payments.
- Zod validates every body, query and param; unknown fields are rejected.
- Prisma parameterises all queries; raw SQL is limited to parameterised
  `SELECT ... FOR UPDATE` locks.
- Helmet, strict CORS origins, request size limits, global/auth/payment rate
  limits, and no stack traces or internal details in production responses.
- Payment success is never trusted from the client; it is derived from the
  server-side order, amount and gateway signature/state.

---

## Tests

```bash
npm test
```

The suite covers:

- registration, login, logout/revocation, profile and password changes
- validation and error envelopes
- movie/city/theatre/show filters, search and seat map DTOs
- max-8-seat and duplicate-seat validation
- concurrent seat locks and concurrent duplicate bookings (only one wins)
- expired holds, ownership checks, RBAC and admin-only routes
- full booking → payment order → verification → QR ticket → cancellation flow
- server-side price calculation (paise, fee and GST rounding)
- admin movie CRUD, theatre/show creation and booking inspection

---

## Frontend integration

The existing Vue 3 app talks to this API through `frontend/src/services/*` and
`frontend/src/stores/booking.js`. Point it at the API with:

```dotenv
# frontend/.env
VITE_API_URL=http://localhost:5000/api
```

Then run `npm run dev` in `frontend/` and `npm run dev` in `backend/`.
