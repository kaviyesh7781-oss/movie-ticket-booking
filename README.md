# NEXTROW — Movie Ticket Booking

A complete movie-ticket-booking application: a Vue 3 frontend with the original
NEXTROW design, backed by a secure Express + PostgreSQL + Prisma REST API.

```
backend/    Express + TypeScript + Prisma API (seat locking, bookings, payments, admin)
frontend/   Vue 3 + Vite booking experience, wired to the API
```

## Features

- Browse movies, cities, theatres, screens and shows with filters and search.
- Per-show seat availability with a live seat map (A–H × 1–12).
- Database-level concurrency control, 5-minute temporary seat holds and a
  hard limit of 8 seats per booking.
- Server-calculated prices, convenience fee and GST in integer paise.
- JWT authentication, bcrypt hashing, RBAC, ownership checks, Zod validation,
  rate limiting, Helmet, CORS and safe error envelopes.
- Pending bookings, payment window, mock payment provider and optional
  Razorpay test mode with signature/webhook verification.
- Confirmed bookings with an e-ticket QR that contains only a signed booking
  reference.
- Seeded demo data for Madurai, Chennai, Coimbatore and Bengaluru plus admin
  endpoints, a dashboard, Swagger docs and an automated test suite.

## Quick start

```bash
# 1. API
cd backend
npm install
cp .env.example .env          # set DATABASE_URL + JWT_SECRET
npm run prisma:generate
npm run prisma:push
npm run seed
npm run dev                   # http://localhost:5000

# 2. Web app (in a second terminal)
cd frontend
npm install
cp .env.example .env
npm run dev                   # http://localhost:5173
```

If PostgreSQL is not installed locally, the backend ships an embedded
development database:

```bash
cd backend
npm run db:start
# DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/movie_booking?schema=public
```

Demo accounts: `user@nextrow.dev / User@12345` and
`admin@nextrow.dev / Admin@12345`.

- API docs: <http://localhost:5000/api/docs>
- Health: <http://localhost:5000/api/health>
- Backend guide: [`backend/README.md`](backend/README.md)
- Frontend guide: [`frontend/README.md`](frontend/README.md)

## Tests

```bash
cd backend
npm test          # Vitest + Supertest, uses movie_booking_test
```

The suite includes concurrent lock/booking races, hold expiry, max-seat and
ownership checks, the full booking → payment → ticket flow, pricing and admin
RBAC.

## Environment

Copy `.env.example` in each package. `backend/.env` holds the database URL,
JWT secret, pricing and optional Razorpay credentials; `frontend/.env` holds
`VITE_API_URL`. Never commit real secrets or the embedded database directory.
