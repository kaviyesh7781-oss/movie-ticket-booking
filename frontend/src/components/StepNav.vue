<script setup>
import { booking } from '../stores/booking'

const steps = [
  { number: 1, label: 'Movies' },
  { number: 2, label: 'Theatre & showtime' },
  { number: 3, label: 'Seats' },
  { number: 4, label: 'Checkout' },
]
</script>

<template>
  <nav class="steps" aria-label="Booking progress">
    <div class="container steps-inner">
      <button
        v-for="step in steps"
        :key="step.number"
        type="button"
        class="step"
        :class="{
          'is-active': booking.state.step === step.number,
          'is-complete': booking.state.step > step.number,
          'is-locked': !booking.canGoToStep(step.number),
        }"
        :disabled="!booking.canGoToStep(step.number) || booking.state.step === step.number"
        :aria-current="booking.state.step === step.number ? 'step' : undefined"
        @click="booking.goToStep(step.number)"
      >
        <span class="step-dot" aria-hidden="true">
          <svg
            v-if="booking.state.step > step.number"
            width="11"
            height="11"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="m5 12.5 4.5 4.5L19 7.5"
              stroke="currentColor"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <template v-else>{{ step.number }}</template>
        </span>
        <span class="step-label">{{ step.label }}</span>
      </button>
    </div>
  </nav>
</template>
