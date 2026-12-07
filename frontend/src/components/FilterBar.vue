<script setup>
import { computed } from 'vue'
import CitySelect from './CitySelect.vue'
import DateStrip from './DateStrip.vue'
import { booking } from '../stores/booking'

defineProps({
  resultCount: { type: Number, default: 0 },
})

const cityId = computed({
  get: () => booking.state.cityId,
  set: (value) => booking.setCity(value),
})

const date = computed({
  get: () => booking.state.date,
  set: (value) => booking.setDate(value),
})

const genre = computed({
  get: () => booking.state.genre,
  set: (value) => booking.setGenre(value),
})

const query = computed({
  get: () => booking.state.query,
  set: (value) => booking.setQuery(value),
})

const genres = computed(() => ['All', ...booking.genres])
</script>

<template>
  <div class="filters">
    <div class="filter-top">
      <div class="filter-title">
        Find your next movie
        <span>{{ resultCount }} {{ resultCount === 1 ? 'title' : 'titles' }} in {{ booking.cityName }}</span>
      </div>

      <div class="search-field">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.8" />
          <path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
        <label class="sr-only" for="movie-search">Search movies</label>
        <input
          id="movie-search"
          v-model="query"
          type="search"
          placeholder="Search movies…"
          autocomplete="off"
        />
        <button
          v-if="query"
          type="button"
          class="search-clear"
          aria-label="Clear search"
          @click="query = ''"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </div>

    <div class="filter-rows">
      <div class="filter-row">
        <span class="filter-label">City</span>
        <div class="filter-body filter-city">
          <CitySelect v-model="cityId" :cities="booking.state.cities" />
        </div>
      </div>

      <div class="filter-row">
        <span class="filter-label">Date</span>
        <div class="filter-body">
          <DateStrip v-model="date" />
        </div>
      </div>

      <div class="filter-row">
        <span class="filter-label">Genre</span>
        <div class="filter-body">
          <div class="chip-row" role="group" aria-label="Filter by genre">
            <button
              v-for="item in genres"
              :key="item"
              type="button"
              class="chip"
              :class="{ 'is-active': genre === item }"
              :aria-pressed="genre === item"
              @click="genre = item"
            >
              {{ item }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
