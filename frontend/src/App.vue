<script setup>
import { computed, onMounted } from 'vue'
import AppHeader from './components/AppHeader.vue'
import AuthModal from './components/AuthModal.vue'
import StepNav from './components/StepNav.vue'
import ToastStack from './components/ToastStack.vue'
import MovieListingView from './views/MovieListingView.vue'
import TheatreShowtimeView from './views/TheatreShowtimeView.vue'
import SeatMapView from './views/SeatMapView.vue'
import BookingSummaryView from './views/BookingSummaryView.vue'
import BookingSuccessView from './views/BookingSuccessView.vue'
import { booking } from './stores/booking'

onMounted(() => {
  void booking.bootstrap()
})

const stepViews = {
  1: MovieListingView,
  2: TheatreShowtimeView,
  3: SeatMapView,
  4: BookingSummaryView,
}

const currentView = computed(() =>
  booking.state.confirmation
    ? BookingSuccessView
    : (stepViews[booking.state.step] ?? MovieListingView),
)

const viewKey = computed(() =>
  booking.state.confirmation ? 'confirmation' : `step-${booking.state.step}`,
)
</script>

<template>
  <div class="app-shell">
    <AppHeader />
    <StepNav v-if="!booking.state.confirmation" />

    <main class="app-main">
      <Transition name="view" mode="out-in">
        <component :is="currentView" :key="viewKey" />
      </Transition>
    </main>

    <footer class="app-footer">
      <div class="container app-footer__inner">
        <span class="footer-brand">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M3 8h18v10H3z"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
            />
            <path
              d="M7 8v10M17 8v10"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-dasharray="2.4 2.4"
            />
          </svg>
          NEXTROW
        </span>
        <span>Great seats. Zero queue. · Secure checkout with server-verified payments.</span>
      </div>
    </footer>

    <AuthModal />
    <ToastStack />
  </div>
</template>
