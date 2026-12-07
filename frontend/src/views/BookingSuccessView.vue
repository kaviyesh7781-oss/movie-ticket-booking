<script setup>
import { computed } from 'vue'
import MoviePoster from '../components/MoviePoster.vue'
import { booking } from '../stores/booking'
import { formatISODateLong, formatTime, money } from '../utils/format'

const confirmation = computed(() => booking.state.confirmation)
const movie = computed(() => confirmation.value?.movie ?? null)

const PAYMENT_LABELS = {
  upi: 'UPI',
  card: 'Credit / debit card',
  netbanking: 'Netbanking',
  mock: 'Mock gateway (test)',
  razorpay: 'Razorpay',
}

const paymentLabel = computed(
  () => PAYMENT_LABELS[String(confirmation.value?.payment).toLowerCase()] ?? 'Online payment',
)

const qrDataUrl = computed(() => confirmation.value?.qrDataUrl ?? null)

const qrCells = computed(() => {
  const code = confirmation.value?.id ?? ''
  let hash = 2166136261
  for (let i = 0; i < code.length; i += 1) {
    hash ^= code.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  const cells = []
  for (let row = 0; row < 9; row += 1) {
    for (let column = 0; column < 9; column += 1) {
      const finder =
        (row < 3 && column < 3) || (row < 3 && column > 5) || (row > 5 && column < 3)

      if (finder) {
        cells.push(row % 2 === 0 || column % 2 === 0)
      } else {
        hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0
        cells.push((hash & 0x8000) === 0)
      }
    }
  }

  return cells
})

function printTicket() {
  window.print()
}
</script>

<template>
  <div class="success-wrap">
    <template v-if="confirmation">
      <div class="success-hero">
        <div class="success-check" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
            <path
              d="m5 12.5 4.5 4.5L19 7.5"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <span class="eyebrow">Booking confirmed</span>
        <h1>You're all set!</h1>
        <p>
          Your seats are locked in. Show this e-ticket at the gate — it's also available from
          “My bookings” any time.
        </p>
        <div class="success-code">
          Booking ID <strong>{{ confirmation.id }}</strong>
        </div>
      </div>

      <article class="ticket" aria-label="E-ticket">
        <div class="ticket-main">
          <div class="ticket-brand">
            <span class="brand-name">NEXTROW</span>
            <span>E-ticket · {{ confirmation.cityName }}</span>
          </div>

          <div class="ticket-movie">
            <div v-if="movie" class="ticket-poster">
              <MoviePoster :movie="movie" />
            </div>
            <div class="ticket-title">
              <h2>{{ confirmation.movieTitle }}</h2>
              <p>
                {{ confirmation.format }} · {{ confirmation.language }} ·
                {{ confirmation.theatreName }}
              </p>
            </div>
          </div>

          <dl class="ticket-meta">
            <div>
              <dt>Date</dt>
              <dd>{{ formatISODateLong(confirmation.date) }}</dd>
            </div>
            <div>
              <dt>Showtime</dt>
              <dd>{{ formatTime(confirmation.time) }}</dd>
            </div>
            <div>
              <dt>Venue</dt>
              <dd>
                {{ confirmation.theatreName }}<br />
                {{ confirmation.theatreArea }}, {{ confirmation.cityName }}
              </dd>
            </div>
            <div>
              <dt>Seats ({{ confirmation.seats.length }})</dt>
              <dd>
                <div class="ticket-seats">
                  <span v-for="seat in confirmation.seats" :key="seat.id" class="seat-chip">
                    {{ seat.id }}
                  </span>
                </div>
              </dd>
            </div>
            <div>
              <dt>Booked by</dt>
              <dd>
                {{ confirmation.customer.name }}<br />
                <span class="muted">{{ confirmation.customer.phone }}</span>
              </dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>{{ paymentLabel }}</dd>
            </div>
          </dl>
        </div>

        <div class="ticket-side">
          <div
            class="qr"
            role="img"
            :aria-label="`Booking QR code for ${confirmation.id}`"
          >
            <img
              v-if="qrDataUrl"
              class="qr-image"
              :src="qrDataUrl"
              alt=""
              width="132"
              height="132"
            />
            <template v-else>
              <span
                v-for="(filled, index) in qrCells"
                :key="index"
                class="qr-cell"
                :class="{ on: filled }"
              />
            </template>
          </div>
          <div class="ticket-total">
            <span>Total paid</span>
            <strong>{{ money(confirmation.total) }}</strong>
          </div>
          <span class="ticket-code">{{ confirmation.id }}</span>
        </div>
      </article>

      <div class="success-actions">
        <button type="button" class="btn btn-primary" @click="booking.startNewBooking()">
          Book another show
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 12h14m-6-6 6 6-6 6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <button type="button" class="btn btn-outline" @click="printTicket">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v6H7z"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          Print ticket
        </button>
      </div>
    </template>

    <div v-else class="empty-state">
      <h3>No recent booking</h3>
      <p>Your bookings live in your NEXTROW account under “My bookings”.</p>
      <button type="button" class="btn btn-primary" @click="booking.startNewBooking()">
        Book tickets
      </button>
    </div>
  </div>
</template>
