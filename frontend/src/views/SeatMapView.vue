<script setup>
import { computed } from 'vue'
import OrderSummary from '../components/OrderSummary.vue'
import { booking } from '../stores/booking'
import {
  AISLE_AFTER,
  MAX_SEATS_PER_BOOKING,
  SEAT_ROWS,
  SEAT_TIERS,
  SEATS_PER_ROW,
  getBookedSeatIds,
  makeSeat,
} from '../data/catalog'
import { formatISODate, formatTime, money, plural } from '../utils/format'

const movie = computed(() => booking.movie)
const show = computed(() => booking.state.show)
const theatre = computed(() => booking.theatre)

const basePrice = computed(() => show.value?.price ?? 0)

const bookedIds = computed(() => getBookedSeatIds(show.value, booking.confirmedSeatIds))
const selectedIds = computed(() => new Set(booking.state.seats.map((seat) => seat.id)))

const rows = computed(() =>
  Object.fromEntries(
    SEAT_ROWS.map((row) => [
      row,
      Array.from({ length: SEATS_PER_ROW }, (_, index) =>
        makeSeat(row, index + 1, basePrice.value),
      ),
    ]),
  ),
)

const columns = Array.from({ length: SEATS_PER_ROW }, (_, index) => index + 1)
const firstBlock = columns.slice(0, AISLE_AFTER)
const secondBlock = columns.slice(AISLE_AFTER)

const tierGroups = computed(() =>
  SEAT_TIERS.map((tier) => ({
    ...tier,
    price: basePrice.value + tier.premium,
    rows: tier.rows,
  })),
)

const totalSeats = SEAT_ROWS.length * SEATS_PER_ROW
const bookedCount = computed(() => bookedIds.value.size)
const selectedCount = computed(() => booking.seatCount)
const availableCount = computed(() =>
  Math.max(0, totalSeats - bookedCount.value - selectedCount.value),
)

function isBooked(seat) {
  return bookedIds.value.has(seat.id)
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
  const status = isBooked(seat) ? 'booked' : isSelected(seat) ? 'selected' : 'available'
  return `Seat ${seat.id}, ${seat.tierLabel}, ${money(seat.price)}, ${status}`
}

function toggleSeat(seat) {
  if (isBooked(seat)) return
  booking.toggleSeat(seat)
}

function rowSeats(row) {
  return rows.value[row]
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

          <div class="screen-wrap" aria-hidden="true">
            <div class="screen" />
            <span class="screen-label">All eyes this way</span>
          </div>

          <div class="seat-map-scroll">
            <div class="seat-map" role="group" aria-label="Seat map. Rows A to H, seats 1 to 12.">
              <div class="seat-numbers" aria-hidden="true">
                <span class="row-label" />
                <div class="seat-block">
                  <span v-for="column in firstBlock" :key="column" class="seat-number">
                    {{ column }}
                  </span>
                </div>
                <div class="aisle" />
                <div class="seat-block">
                  <span v-for="column in secondBlock" :key="column" class="seat-number">
                    {{ column }}
                  </span>
                </div>
                <span class="row-label" />
              </div>

              <template v-for="tier in tierGroups" :key="tier.key">
                <div class="seat-tier">
                  <span>{{ tier.label }}</span>
                  <span class="tier-price">{{ money(tier.price) }}</span>
                </div>

                <div v-for="row in tier.rows" :key="row" class="seat-row">
                  <span class="row-label" aria-hidden="true">{{ row }}</span>
                  <div class="seat-block">
                    <button
                      v-for="seat in rowSeats(row).slice(0, AISLE_AFTER)"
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
                      v-for="seat in rowSeats(row).slice(AISLE_AFTER)"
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
                  <span class="row-label" aria-hidden="true">{{ row }}</span>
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
                Booked
                <span class="legend-count">{{ bookedCount }}</span>
              </span>
            </div>
            <span class="legend-count">Seats are held for 8 minutes</span>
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
          :disabled="!selectedCount"
          @click="booking.goToStep(4)"
        >
          Continue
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
