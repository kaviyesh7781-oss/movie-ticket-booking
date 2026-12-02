<script setup>
import { computed } from 'vue'
import { nextDays } from '../utils/format'

const props = defineProps({
  modelValue: { type: String, required: true },
  days: { type: Number, default: 7 },
})

const emit = defineEmits(['update:modelValue'])

const dates = computed(() => nextDays(props.days))

function select(iso) {
  emit('update:modelValue', iso)
}
</script>

<template>
  <div class="date-strip" role="group" aria-label="Choose a date">
    <button
      v-for="date in dates"
      :key="date.iso"
      type="button"
      class="date-card"
      :class="{ 'is-active': date.iso === modelValue }"
      :aria-pressed="date.iso === modelValue"
      :aria-label="`${date.weekday} ${date.day} ${date.month}`"
      @click="select(date.iso)"
    >
      <span class="date-day">{{ date.weekday }}</span>
      <span class="date-num">{{ date.day }}</span>
      <span class="date-month">{{ date.month }}</span>
    </button>
  </div>
</template>
