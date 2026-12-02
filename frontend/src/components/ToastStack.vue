<script setup>
import { booking } from '../stores/booking'
</script>

<template>
  <Transition name="toast">
    <div
      v-if="booking.state.toast"
      class="toast"
      :class="`is-${booking.state.toast.type}`"
      role="status"
      aria-live="polite"
    >
      <span class="toast-dot" aria-hidden="true" />
      {{ booking.state.toast.message }}
    </div>
  </Transition>
</template>
