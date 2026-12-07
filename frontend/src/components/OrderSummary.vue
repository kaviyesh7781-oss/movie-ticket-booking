<script setup>
import { computed } from 'vue'
import MoviePoster from './MoviePoster.vue'
import { booking } from '../stores/booking'
import { formatISODate, formatTime, money, plural } from '../utils/format'

defineProps({
  cta: { type: Boolean, default: true },
})

const movie = computed(() => booking.movie)
const show = computed(() => booking.state.show)
const theatre = computed(() => booking.theatre)
const seats = computed(() => booking.state.seats)
const count = computed(() => booking.seatCount)
</script>

<template>
  <aside class="order-card" aria-label="Booking summary">
    <div class="order-movie">
      <div v-if="movie" class="order-movie-poster">
        <MoviePoster :movie="movie" />
      </div>
      <div class="order-movie-body">
        <h3>{{ movie?.title }}</h3>
        <p>
          {{ booking.cityName }}
          <template v-if="show"> · {{ show.format }} · {{ show.language }}</template>
        </p>
      </div>
    </div>

    <dl class="order-show">
      <div class="order-show-row">
        <dt>Theatre</dt>
        <dd>
          {{ theatre?.name }}<template v-if="theatre">, {{ theatre.area }}</template>
        </dd>
      </div>
      <div class="order-show-row">
        <dt>Date</dt>
        <dd>{{ formatISODate(booking.state.date) }}</dd>
      </div>
      <div class="order-show-row">
        <dt>Showtime</dt>
        <dd v-if="show">{{ formatTime(show.time) }}</dd>
      </div>
    </dl>

    <div class="order-seats">
      <div class="order-section-label">
        Seats
        <span>{{ count }} {{ plural(count, 'ticket') }}</span>
      </div>
      <div v-if="seats.length" class="seat-chips">
        <span v-for="seat in seats" :key="seat.id" class="seat-chip">{{ seat.id }}</span>
      </div>
      <p v-else class="seat-chip-empty">No seats selected yet</p>
    </div>

    <div class="bill">
      <div class="bill-row">
        <span>Tickets ({{ count }})</span>
        <span>{{ money(booking.subtotal) }}</span>
      </div>
      <div class="bill-row bill-fee">
        <span>Convenience fee</span>
        <span>{{ money(booking.convenienceFee) }}</span>
      </div>
      <div class="bill-row bill-fee">
        <span>GST ({{ booking.pricing.gstPercent }}%)</span>
        <span>{{ money(booking.gstAmount) }}</span>
      </div>
    </div>

    <div class="bill-total">
      <span>Total</span>
      <strong>{{ money(booking.total) }}</strong>
    </div>

    <button
      v-if="cta"
      type="button"
      class="btn btn-primary btn-block btn-order"
      :disabled="!count"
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

    <p class="order-footnote">
      {{
        count
          ? 'Convenience fee includes applicable taxes.'
          : 'Select up to 8 seats to continue.'
      }}
    </p>
  </aside>
</template>
