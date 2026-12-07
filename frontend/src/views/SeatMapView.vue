<script setup>
import { computed } from 'vue'
import OrderSummary from '../components/OrderSummary.vue'
import { booking } from '../stores/booking'
import { MAX_SEATS_PER_BOOKING } from '../constants'
import { formatISODate, formatTime, money, plural } from '../utils/format'

const movie = computed(() => booking.movie)
const show = computed(() => booking.state.show)
const theatre = computed(() => booking.theatre)
const tiers = computed(() => booking.seatTiers)
const seatMap = computed(() => booking.state.seatMap)
const loading = computed(() => booking.state.seatsLoading)
const error = computed(() => booking.state.seatsError)
const locking = computed(() => booking.state.locking)

const selectedIds = computed(() => new Set(booking.state.seats.map((seat) => seat.id)))
const selectedCount = computed(() => booking.seatCount)

const summary = computed(() => booking.seatSummary)
const bookedCount = computed(() => summary.value.booked + summary.value.locked)
const availableCount = computed(() => Math.max(0, summary.value.available - selectedCount.value))

const columns = computed(() => booking.seatColumns || 12)
const half = computed(() => Math.ceil(columns.value / 2))
const columnNumbers = computed(() => Array.from({ length: columns.value }, (_, index) => index + 1))

function isBooked(seat) {
  return seat.status === 'BOOKED' || (seat.status === 'LOCKED' && !seat.lockedByMe)
}

function isSelected(seat) {
  return selectedIds.value.has(seat.id)
}

function seatState(seat) {
  if (isBooked(seat)) return 'is-booked'
  if (isSelected(seat)) return 'is-selected'
  return 'is-available'
}

function seatLabel(seat) {
  const status = isBooked(seat) ? 'unavailable' : isSelected(seat) ? 'selected' : 'available'
  return `Seat ${seat.id}, ${seat.tierLabel}, ${money(seat.price)}, ${status}`
}

function toggleSeat(seat) {
  if (isBooked(seat)) return
  booking.toggleSeat(seat)
}

function rowSeats(row) {
  return row.seats
}
</script>

<template>
  <div class="container">
    <button type="button" class="back-link" @click="booking.goToStep(2)">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M19 12H5m6 6-6-6 6-6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      Theatres &amp; showtimes
    </button>

    <template v-if="movie && show">
      <div class="page-head">
        <div>
          <h1 class="page-title">Pick your seats</h1>
          <p class="page-sub">
            {{ movie.title }} · {{ theatre?.name }} · {{ formatISODate(booking.state.date) }} ·
            {{ formatTime(show.time) }}
          </p>
        </div>
      </div>

      <div class="seat-layout">
        <section class="panel seat-panel" aria-labelledby="seat-map-title">
          <div class="seat-panel-head">
            <div>
              <h2 id="seat-map-title">Choose your seats</h2>
              <p>{{ show.format }} · {{ show.language }} · {{ theatre?.area }}</p>
            </div>
            <span class="seat-max">Max {{ MAX_SEATS_PER_BOOKING }} seats</span>
          </div>

          <div v-if="loading" class="empty-state" aria-live="polite">
            <h3>Checking seat availability…</h3>
            <p>This usually takes a moment.</p>
          </div>

          <div v-else-if="error" class="empty-state" role="alert">
            <h3>We couldn't load the seats</h3>
            <p>{{ error }}</p>
            <button type="button" class="btn btn-outline" @click="booking.loadSeats()">
              Try again
            </button>
          </div>

          <template v-else-if="tiers.length">
            <div class="screen-wrap" aria-hidden="true">
              <div class="screen" />
              <span class="screen-label">All eyes this way</span>
            </div>

            <div class="seat-map-scroll">
              <div
                class="seat-map"
                role="group"
                :aria-label="`Seat map. ${columns} seats per row.`"
              >
                <div class="seat-numbers" aria-hidden="true">
                  <span class="row-label" />
                  <div class="seat-block">
                    <span v-for="column in columnNumbers.slice(0, half)" :key="column" class="seat-number">
                      {{ column }}
                    </span>
                  </div>
                  <div class="aisle" />
                  <div class="seat-block">
                    <span v-for="column in columnNumbers.slice(half)" :key="column" class="seat-number">
                      {{ column }}
                    </span>
                  </div>
                  <span class="row-label" />
                </div>

                <template v-for="tier in tiers" :key="tier.key">
                  <div class="seat-tier">
                    <span>{{ tier.label }}</span>
                    <span class="tier-price">{{ money(tier.price) }}</span>
                  </div>

                  <div v-for="row in tier.rows" :key="row.row" class="seat-row">
                    <span class="row-label" aria-hidden="true">{{ row.row }}</span>
                    <div class="seat-block">
                      <button
                        v-for="seat in rowSeats(row).slice(0, half)"
                        :key="seat.id"
                        type="button"
                        class="seat"
                        :class="seatState(seat)"
                        :disabled="isBooked(seat)"
                        :aria-pressed="isSelected(seat)"
                        :aria-label="seatLabel(seat)"
                        :title="seatLabel(seat)"
                        @click="toggleSeat(seat)"
                      />
                    </div>
                    <div class="aisle" />
                    <div class="seat-block">
                      <button
                        v-for="seat in rowSeats(row).slice(half)"
                        :key="seat.id"
                        type="button"
                        class="seat"
                        :class="seatState(seat)"
                        :disabled="isBooked(seat)"
                        :aria-pressed="isSelected(seat)"
                        :aria-label="seatLabel(seat)"
                        :title="seatLabel(seat)"
                        @click="toggleSeat(seat)"
                      />
                    </div>
                    <span class="row-label" aria-hidden="true">{{ row.row }}</span>
                  </div>
                </template>
              </div>
            </div>

            <div class="legend-panel">
              <div class="seat-legend">
                <span class="legend-item">
                  <span class="legend-seat available" aria-hidden="true" />
                  Available
                  <span class="legend-count">{{ availableCount }}</span>
                </span>
                <span class="legend-item">
                  <span class="legend-seat selected" aria-hidden="true" />
                  Selected
                  <span class="legend-count">{{ selectedCount }}</span>
                </span>
                <span class="legend-item">
                  <span class="legend-seat booked" aria-hidden="true" />
                  Booked / held
                  <span class="legend-count">{{ bookedCount }}</span>
                </span>
              </div>
              <span v-if="booking.lockCountdown" class="lock-timer" role="status">
                Seats held for {{ booking.lockCountdown }}
              </span>
              <span v-else class="legend-count">
                Seats are held for {{ seatMap?.lockMinutes ?? 5 }} minutes
              </span>
            </div>
          </template>

          <div v-else class="empty-state">
            <h3>No seats configured</h3>
            <p>This show has no seat layout yet. Please pick another showtime.</p>
          </div>
        </section>

        <OrderSummary />
      </div>

      <div class="mobile-cta">
        <div class="mobile-cta-total">
          <span>{{ selectedCount }} {{ plural(selectedCount, 'seat') }} selected</span>
          <strong>{{ money(booking.total) }}</strong>
        </div>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="!selectedCount || locking || loading || Boolean(error)"
          @click="booking.goToStep(4)"
        >
          <span v-if="locking" class="spinner" aria-hidden="true" />
          {{ locking ? 'Holding seats…' : 'Continue' }}
          <svg v-if="!locking" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 12h14m-6-6 6 6-6 6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </template>

    <div v-else class="empty-state">
      <h3>Pick a showtime first</h3>
      <p>We need a movie and showtime before you can choose seats.</p>
      <button type="button" class="btn btn-primary" @click="booking.goToStep(1)">
        Browse movies
      </button>
    </div>
  </div>
</template>
