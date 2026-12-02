<script setup>
import MoviePoster from './MoviePoster.vue'
import { formatDuration, formatRating } from '../utils/format'

defineProps({
  movie: { type: Object, required: true },
})

defineEmits(['select'])
</script>

<template>
  <button type="button" class="movie-card" @click="$emit('select', movie.id)">
    <div class="movie-card-poster">
      <MoviePoster :movie="movie" />
      <span class="rating-badge" :aria-label="`Rated ${formatRating(movie.rating)} out of 10`">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />
        </svg>
        {{ formatRating(movie.rating) }}<span>/10</span>
      </span>
      <span class="poster-cta">
        Book tickets
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5 12h14m-6-6 6 6-6 6"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
    </div>

    <div class="movie-card-info">
      <h3>{{ movie.title }}</h3>
      <p class="movie-meta">
        {{ movie.languages.join(', ') }} · {{ formatDuration(movie.duration) }}
      </p>
      <div class="movie-tags">
        <span v-for="genre in movie.genres" :key="genre">{{ genre }}</span>
        <span class="cert">{{ movie.certificate }}</span>
      </div>
    </div>
  </button>
</template>
