<script setup>
import { computed } from 'vue'
import FilterBar from '../components/FilterBar.vue'
import MovieCard from '../components/MovieCard.vue'
import MoviePoster from '../components/MoviePoster.vue'
import { booking } from '../stores/booking'
import { formatDuration, formatISODate, formatRating } from '../utils/format'
import { withAlpha } from '../utils/color'

const featured = computed(() => booking.featured)
const loading = computed(() => booking.state.moviesLoading)
const error = computed(() => booking.state.moviesError)

const heroStyle = computed(() => {
  const poster = featured.value?.poster
  if (!poster) return {}
  return {
    '--hero-a': poster.colors[0],
    '--hero-b': poster.colors[2],
    '--hero-glow': withAlpha(poster.glow, 0.55),
  }
})

function matchesFilters(movie, { genre, query }, includeLanguages = true) {
  const term = query.trim().toLowerCase()
  if (genre !== 'All' && !movie.genres.includes(genre)) return false
  if (!term) return true
  const haystack = `${movie.title} ${movie.genres.join(' ')}${
    includeLanguages ? ` ${movie.languages.join(' ')}` : ''
  }`.toLowerCase()
  return haystack.includes(term)
}

const filteredMovies = computed(() =>
  booking.state.movies.filter((movie) => matchesFilters(movie, booking.state)),
)

const upcoming = computed(() =>
  booking.state.upcoming.filter((movie) => matchesFilters(movie, booking.state, false)),
)

function bookFeatured() {
  if (featured.value) booking.selectMovie(featured.value.id)
}

function clearFilters() {
  booking.setGenre('All')
  booking.setQuery('')
}
</script>

<template>
  <div class="container">
    <section v-if="featured" class="hero" :style="heroStyle" aria-labelledby="featured-title">
      <div class="hero-copy">
        <span class="eyebrow">In cinemas now</span>
        <h1 id="featured-title">{{ featured.title }}</h1>
        <div class="hero-meta">
          <span class="stars">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />
            </svg>
            {{ formatRating(featured.rating) }}
          </span>
          <span>{{ featured.votes }} votes</span>
          <span class="dot" aria-hidden="true" />
          <span class="cert">{{ featured.certification }}</span>
          <span>{{ formatDuration(featured.duration) }}</span>
          <span class="dot" aria-hidden="true" />
          <span>{{ featured.languages.join(' · ') }}</span>
          <span class="dot" aria-hidden="true" />
          <span>{{ featured.genres.join(' · ') }}</span>
        </div>
        <p class="hero-tagline">{{ featured.synopsis }}</p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary" @click="bookFeatured">
            Book tickets
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 12h14m-6-6 6 6-6 6"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
          <span class="hero-date">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3.5" y="5.5" width="17" height="15" rx="3" stroke="currentColor" stroke-width="1.7" />
              <path d="M8 3.5v4M16 3.5v4M3.5 10h17" stroke="currentColor" stroke-width="1.7" />
            </svg>
            {{ booking.cityName }} · {{ formatISODate(booking.state.date) }}
          </span>
        </div>
      </div>

      <div class="hero-art">
        <MoviePoster :movie="featured" variant="hero" />
      </div>
    </section>

    <FilterBar :result-count="filteredMovies.length" />

    <section class="section" aria-labelledby="now-showing">
      <div class="section-head">
        <div>
          <h2 id="now-showing" class="section-title">
            Now showing in {{ booking.cityName }}
            <span class="count-pill">{{ filteredMovies.length }}</span>
          </h2>
          <p class="section-sub">Pick a movie to see theatres and showtimes near you.</p>
        </div>
      </div>

      <div v-if="loading" class="empty-state" aria-live="polite">
        <h3>Loading movies…</h3>
        <p>Fetching the latest shows in {{ booking.cityName }}.</p>
      </div>

      <div v-else-if="error" class="empty-state" role="alert">
        <h3>We couldn't load the movies</h3>
        <p>{{ error }}</p>
        <button type="button" class="btn btn-outline" @click="booking.loadMovies()">Try again</button>
      </div>

      <div v-else-if="filteredMovies.length" class="movie-grid">
        <MovieCard
          v-for="movie in filteredMovies"
          :key="movie.id"
          :movie="movie"
          @select="booking.selectMovie($event)"
        />
      </div>

      <div v-else class="empty-state">
        <h3>Nothing matches those filters</h3>
        <p>Try a different genre or search term, or pick another date.</p>
        <button type="button" class="btn btn-outline" @click="clearFilters">Clear filters</button>
      </div>
    </section>

    <section v-if="!loading && upcoming.length" class="section" aria-labelledby="coming-soon">
      <div class="section-head">
        <div>
          <h2 id="coming-soon" class="section-title">Coming soon</h2>
          <p class="section-sub">Mark the date — tickets open closer to release.</p>
        </div>
      </div>

      <div class="coming-grid">
        <article v-for="movie in upcoming" :key="movie.id" class="coming-card">
          <div class="coming-card-poster">
            <MoviePoster :movie="movie" />
          </div>
          <div class="coming-card-body">
            <h3>{{ movie.title }}</h3>
            <p>{{ movie.genres.join(' · ') }} · {{ movie.languages.join(', ') }}</p>
            <span class="release-pill">
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="3.5" y="5.5" width="17" height="15" rx="3" stroke="currentColor" stroke-width="2" />
                <path d="M8 3.5v4M16 3.5v4M3.5 10h17" stroke="currentColor" stroke-width="2" />
              </svg>
              Releasing {{ formatISODate(movie.releaseDate) }}
            </span>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>
