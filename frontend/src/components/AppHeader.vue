<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import CitySelect from './CitySelect.vue'
import MoviePoster from './MoviePoster.vue'
import { booking } from '../stores/booking'
import { formatISODate, formatTime, money } from '../utils/format'

const showBookings = ref(false)

const savedBookings = computed(() =>
  booking.state.bookings.map((entry) => ({
    ...entry,
    seatLabel: entry.seats.map((seat) => seat.id).join(', '),
  })),
)

const userInitials = computed(() => {
  const name = booking.state.user?.name || 'N'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
})

function goHome() {
  if (booking.state.confirmation) {
    booking.startNewBooking()
  } else {
    booking.goToStep(1)
  }
}

function openBookings() {
  if (!booking.state.user) {
    booking.openAuth('login')
    booking.showToast('Sign in to see your bookings.', 'info')
    return
  }
  showBookings.value = true
  void booking.loadBookings()
}

function closeBookings() {
  showBookings.value = false
}

function signOut() {
  showBookings.value = false
  void booking.logout()
}

function onKeydown(event) {
  if (event.key === 'Escape' && showBookings.value) closeBookings()
}

function syncScrollLock(open) {
  document.body.style.overflow = open ? 'hidden' : ''
}

watch(showBookings, syncScrollLock)

onMounted(() => window.addEventListener('keydown', onKeydown))

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <button type="button" class="brand" aria-label="NEXTROW — go to movies" @click="goHome">
        <span class="brand-mark" aria-hidden="true">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 8h18v10H3z"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linejoin="round"
            />
            <path
              d="M7 8v10M17 8v10"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-dasharray="2.4 2.4"
            />
          </svg>
        </span>
        <span class="brand-name">NEXT<b>ROW</b></span>
      </button>

      <div class="header-spacer" />

      <div class="header-actions">
        <CitySelect
          :model-value="booking.state.cityId"
          :cities="booking.state.cities"
          @update:model-value="booking.setCity($event)"
        />

        <button
          v-if="booking.state.user"
          type="button"
          class="header-bookings"
          aria-haspopup="dialog"
          @click="openBookings"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 7h16v11H4z"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linejoin="round"
            />
            <path d="M4 11h16" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 3" />
          </svg>
          <span class="label">My bookings</span>
          <span v-if="booking.state.bookings.length" class="count">
            {{ booking.state.bookings.length }}
          </span>
        </button>

        <button
          v-if="booking.state.user"
          type="button"
          class="account-chip"
          :aria-label="`Signed in as ${booking.state.user.email}. Open account`"
          @click="openBookings"
        >
          <span class="account-avatar" aria-hidden="true">{{ userInitials }}</span>
          <span class="account-name">{{ booking.state.user.name.split(' ')[0] }}</span>
        </button>

        <button
          v-else
          type="button"
          class="btn btn-outline header-signin"
          :disabled="booking.state.authLoading"
          @click="booking.openAuth('login')"
        >
          Sign in
        </button>
      </div>
    </div>
  </header>

  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="showBookings"
        class="modal-backdrop"
        role="presentation"
        @click.self="closeBookings"
      >
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="bookings-title">
          <div class="modal-head">
            <div>
              <h2 id="bookings-title">My bookings</h2>
              <p>{{ booking.state.user?.email }}</p>
            </div>
            <button type="button" class="modal-close" aria-label="Close bookings" @click="closeBookings">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6 6 18"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>

          <div v-if="booking.state.bookingsLoading" class="modal-empty">
            <strong>Loading your bookings…</strong>
            Please wait a moment.
          </div>

          <div v-else-if="savedBookings.length" class="modal-body">
            <article v-for="entry in savedBookings" :key="entry.id" class="saved-booking">
              <div v-if="entry.movie" class="saved-booking-poster">
                <MoviePoster :movie="entry.movie" />
              </div>
              <div class="saved-booking-body">
                <div class="saved-booking-top">
                  <strong>{{ entry.movieTitle }}</strong>
                  <code>{{ entry.id }}</code>
                </div>
                <p class="saved-booking-meta">
                  {{ formatISODate(entry.date) }} · {{ formatTime(entry.time) }}<br />
                  {{ entry.theatreName }}, {{ entry.cityName }} · {{ money(entry.total) }}
                </p>
                <p class="saved-booking-seats">
                  Seats {{ entry.seatLabel }} · {{ entry.format }} {{ entry.language }}
                </p>
                <span class="booking-status" :class="`is-${entry.bookingStatus?.toLowerCase()}`">
                  {{ entry.bookingStatus }} · {{ entry.paymentStatus }}
                </span>
              </div>
            </article>
          </div>

          <div v-else class="modal-empty">
            <strong>No bookings yet</strong>
            Pick a movie and grab the good seats.
          </div>

          <div class="modal-foot">
            <span>{{ savedBookings.length }} {{ savedBookings.length === 1 ? 'booking' : 'bookings' }} · {{ booking.state.user?.name }}</span>
            <button type="button" class="text-button" @click="signOut">Sign out</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
