<script setup>
import { computed } from 'vue'
import DateStrip from '../components/DateStrip.vue'
import MoviePoster from '../components/MoviePoster.vue'
import { booking } from '../stores/booking'
import { groupShowsByFormat } from '../services/adapters'
import {
  formatDuration,
  formatISODate,
  formatRating,
  formatTime,
  money,
} from '../utils/format'

const movie = computed(() => booking.movie)

const date = computed({
  get: () => booking.state.date,
  set: (value) => booking.setDate(value),
})

const theatres = computed(() => booking.state.theatres)
const loading = computed(() => booking.state.showsLoading)
const error = computed(() => booking.state.showsError)
const released = computed(() => movie.value && movie.value.status !== 'COMING_SOON')

function chainName(theatre) {
  return theatre.name.split(' ')[0]
}

function selectShow(theatre, show) {
  booking.selectShow(theatre.id, show)
}
</script>

<template>
  <div class="container">
    <button type="button" class="back-link" @click="booking.goToStep(1)">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M19 12H5m6 6-6-6 6-6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      All movies
    </button>

    <template v-if="movie">
      <div class="page-head">
        <div>
          <h1 class="page-title">Pick a theatre &amp; showtime</h1>
          <p class="page-sub">
            {{ movie.title }} · {{ booking.cityName }} · {{ formatISODate(booking.state.date) }}
          </p>
        </div>
      </div>

      <div class="booking-layout">
        <aside class="movie-aside" aria-label="Movie details">
          <div class="movie-aside-poster">
            <MoviePoster :movie="movie" />
          </div>
          <h2>{{ movie.title }}</h2>
          <div class="movie-aside-meta">
            <span class="stars" style="color: var(--gold)">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />
              </svg>
              {{ formatRating(movie.rating) }}
            </span>
            <span class="dot" aria-hidden="true" />
            <span>{{ movie.certificate }}</span>
            <span class="dot" aria-hidden="true" />
            <span>{{ formatDuration(movie.duration) }}</span>
          </div>
          <div class="movie-aside-meta">
            <span>{{ movie.genres.join(' · ') }}</span>
          </div>
          <p class="movie-aside-synopsis">{{ movie.synopsis }}</p>
          <dl class="movie-aside-credits">
            <div>
              <dt>Director</dt>
              <dd>{{ movie.director }}</dd>
            </div>
            <div>
              <dt>Cast</dt>
              <dd>{{ movie.cast.join(', ') }}</dd>
            </div>
            <div>
              <dt>Language</dt>
              <dd>{{ movie.languages.join(', ') }}</dd>
            </div>
          </dl>
        </aside>

        <div class="content-col">
          <div class="panel date-panel">
            <span class="filter-label">Show date</span>
            <DateStrip v-model="date" />
          </div>

          <div class="theatre-toolbar">
            <div class="theatre-count">
              {{ theatres.length }} {{ theatres.length === 1 ? 'theatre' : 'theatres' }}
              <span>in {{ booking.cityName }}</span>
            </div>
            <div class="showtime-legend">
              <span><i class="status-dot" aria-hidden="true" />Available</span>
              <span><i class="status-dot filling" aria-hidden="true" />Filling fast</span>
              <span><i class="status-dot almost-full" aria-hidden="true" />Almost full</span>
            </div>
          </div>

          <div v-if="loading" class="empty-state" aria-live="polite">
            <h3>Loading showtimes…</h3>
            <p>Checking {{ booking.cityName }} for the latest shows.</p>
          </div>

          <div v-else-if="error" class="empty-state" role="alert">
            <h3>We couldn't load the showtimes</h3>
            <p>{{ error }}</p>
            <button type="button" class="btn btn-outline" @click="booking.loadTheatres()">
              Try again
            </button>
          </div>

          <div v-else-if="theatres.length" class="theatre-list">
            <article v-for="theatre in theatres" :key="theatre.id" class="theatre-card panel">
              <div class="theatre-head">
                <div>
                  <h2 class="theatre-name">
                    {{ theatre.name }}
                    <span class="chain-tag">{{ chainName(theatre) }}</span>
                  </h2>
                  <p class="theatre-location">
                    {{ theatre.area }}
                    <span class="dot" aria-hidden="true">·</span>
                    <span class="distance">{{ theatre.distanceKm }} km away</span>
                  </p>
                  <div class="amenities">
                    <span v-for="amenity in theatre.amenities" :key="amenity" class="amenity">
                      {{ amenity }}
                    </span>
                  </div>
                </div>
              </div>

              <div class="show-groups">
                <div
                  v-for="group in groupShowsByFormat(theatre.shows)"
                  :key="group.label"
                  class="show-group"
                >
                  <span class="show-group-label">{{ group.label }}</span>
                  <div class="showtimes">
                    <button
                      v-for="show in group.shows"
                      :key="show.id"
                      type="button"
                      class="showtime"
                      :class="{ 'is-selected': booking.state.show?.id === show.id }"
                      :aria-label="`${formatTime(show.time)}, ${show.format}, ${show.language}, ${money(show.price)}, ${show.availabilityLabel}`"
                      @click="selectShow(theatre, show)"
                    >
                      <span class="showtime-time">{{ formatTime(show.time) }}</span>
                      <span class="showtime-meta">
                        <i class="status-dot" :class="show.availability" aria-hidden="true" />
                        {{ show.availabilityLabel }} · {{ money(show.price) }}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </div>

          <div v-else class="empty-state">
            <h3>No shows on this date</h3>
            <p v-if="!released">
              {{ movie.title }} releases on {{ formatISODate(movie.releaseDate) }}. Try a later date.
            </p>
            <p v-else>
              Nothing is scheduled in {{ booking.cityName }} for this date. Try another day or city.
            </p>
            <button type="button" class="btn btn-outline" @click="booking.goToStep(1)">
              Browse other movies
            </button>
          </div>
        </div>
      </div>
    </template>

    <div v-else class="empty-state">
      <h3>No movie selected</h3>
      <p>Pick a movie first to see its theatres and showtimes.</p>
      <button type="button" class="btn btn-primary" @click="booking.goToStep(1)">
        Browse movies
      </button>
    </div>
  </div>
</template>
