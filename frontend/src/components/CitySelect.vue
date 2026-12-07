<script setup>
const props = defineProps({
  modelValue: { type: [Number, String], required: true },
  cities: { type: Array, default: () => [] },
  label: { type: String, default: 'Choose a city' },
})

const emit = defineEmits(['update:modelValue'])

function onChange(event) {
  emit('update:modelValue', event.target.value)
}
</script>

<template>
  <label class="city-picker">
    <svg class="pin" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
      <circle cx="12" cy="10" r="2.4" stroke="currentColor" stroke-width="1.8" />
    </svg>
    <span class="sr-only">{{ label }}</span>
    <!--
      Options are fetched asynchronously. Marking the matching option as
      selected keeps the native select in sync even if the options render after
      the initial value was applied.
    -->
    <select :value="Number(props.modelValue)" @change="onChange">
      <option
        v-for="city in cities"
        :key="city.id"
        :value="city.id"
        :selected="Number(city.id) === Number(props.modelValue)"
      >
        {{ city.name }}
      </option>
    </select>
    <svg class="chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
  </label>
</template>
