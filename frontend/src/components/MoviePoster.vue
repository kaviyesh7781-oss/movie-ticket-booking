<script setup>
import { computed } from 'vue'

const props = defineProps({
  movie: { type: Object, required: true },
  variant: { type: String, default: 'card' },
})

const art = computed(() => props.movie.poster)

const posterStyle = computed(() => ({
  '--poster-a': art.value.colors[0],
  '--poster-b': art.value.colors[2],
  '--poster-glow': art.value.glow,
  '--poster-accent': art.value.accent,
}))

const year = computed(() => String(props.movie.releaseDate ?? '').slice(0, 4))
const languageLine = computed(() => props.movie.languages.join(' · '))

const rainLines = Array.from({ length: 18 }, (_, i) => ({
  x: -36 + i * 22,
  y: 12 + ((i * 53) % 190),
  length: 18 + (i % 4) * 6,
}))

const stars = [
  { x: 38, y: 70, r: 1.2 },
  { x: 262, y: 96, r: 1 },
  { x: 72, y: 130, r: 0.8 },
  { x: 238, y: 158, r: 1.4 },
  { x: 110, y: 52, r: 0.9 },
  { x: 276, y: 48, r: 0.8 },
  { x: 44, y: 210, r: 1 },
  { x: 256, y: 250, r: 0.9 },
]
</script>

<template>
  <div
    class="poster"
    :class="`poster--${variant}`"
    :style="posterStyle"
    role="img"
    :aria-label="`${movie.title} poster`"
  >
    <span class="poster-glow" aria-hidden="true" />

    <svg
      class="poster-art"
      viewBox="0 0 300 450"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <!-- Neon grid -->
      <g v-if="art.motif === 'grid'">
        <circle cx="150" cy="208" r="76" :fill="art.glow" opacity="0.4" />
        <circle cx="150" cy="208" r="76" fill="none" :stroke="art.accent" stroke-width="1.4" opacity="0.75" />
        <circle cx="150" cy="208" r="101" fill="none" :stroke="art.accent" stroke-width="0.7" opacity="0.3" />
        <g :stroke="art.accent" stroke-width="0.7" opacity="0.4">
          <path v-for="i in 10" :key="i" :d="`M0 ${300 + i * 12} H300`" />
        </g>
        <g :stroke="art.accent" stroke-width="0.7" opacity="0.32">
          <path d="M150 208 L12 450 M150 208 L70 450 M150 208 L118 450 M150 208 L150 450 M150 208 L182 450 M150 208 L230 450 M150 208 L288 450" />
        </g>
      </g>

      <!-- Monsoon rain -->
      <g v-else-if="art.motif === 'rain'">
        <path
          d="M214 62a44 44 0 1 0 20 66 36 36 0 1 1-20-66"
          :fill="art.accent"
          opacity="0.75"
        />
        <g :stroke="art.accent" stroke-width="1.1" stroke-linecap="round" opacity="0.5">
          <path
            v-for="(line, i) in rainLines"
            :key="i"
            :d="`M${line.x} ${line.y} l-${line.length * 0.5} ${line.length}`"
          />
        </g>
        <path d="M0 386q70-46 148-6t152-14v84H0z" fill="#020b0a" opacity="0.82" />
        <path d="M0 408q86-30 156 2t144-18v58H0z" fill="#010605" opacity="0.85" />
      </g>

      <!-- Arrow -->
      <g v-else-if="art.motif === 'arrow'">
        <path d="M30 440 246 76" :stroke="art.glow" stroke-width="34" opacity="0.24" />
        <path d="M18 456 262 46" :stroke="art.accent" stroke-width="2" opacity="0.55" />
        <path
          d="M192 34 268 58 228 128"
          fill="none"
          :stroke="art.accent"
          stroke-width="11"
          stroke-linejoin="round"
          stroke-linecap="round"
          opacity="0.9"
        />
        <path
          d="M210 108 276 128 240 186"
          fill="none"
          :stroke="art.glow"
          stroke-width="6"
          stroke-linejoin="round"
          stroke-linecap="round"
          opacity="0.6"
        />
        <circle cx="80" cy="340" r="52" :fill="art.glow" opacity="0.22" />
      </g>

      <!-- Orbit -->
      <g v-else-if="art.motif === 'orbit'">
        <circle cx="150" cy="226" r="84" :fill="art.glow" opacity="0.32" />
        <circle cx="150" cy="226" r="84" fill="none" :stroke="art.accent" stroke-width="1.2" opacity="0.55" />
        <ellipse
          cx="150"
          cy="226"
          rx="138"
          ry="34"
          fill="none"
          :stroke="art.accent"
          stroke-width="2"
          opacity="0.55"
          transform="rotate(-18 150 226)"
        />
        <ellipse
          cx="150"
          cy="226"
          rx="116"
          ry="24"
          fill="none"
          :stroke="art.accent"
          stroke-width="0.8"
          opacity="0.3"
          transform="rotate(-18 150 226)"
        />
        <g :fill="art.accent">
          <circle
            v-for="(star, i) in stars"
            :key="i"
            :cx="star.x"
            :cy="star.y"
            :r="star.r"
            opacity="0.7"
          />
        </g>
      </g>

      <!-- Sun -->
      <g v-else-if="art.motif === 'sun'">
        <circle cx="150" cy="306" r="96" :fill="art.glow" opacity="0.55" />
        <circle cx="150" cy="306" r="96" fill="none" :stroke="art.accent" stroke-width="1.2" opacity="0.45" />
        <circle cx="150" cy="306" r="66" :fill="art.accent" opacity="0.16" />
        <g :stroke="art.accent" stroke-width="1" opacity="0.35">
          <path v-for="i in 9" :key="i" :d="`M0 ${312 + i * 15} H300`" />
        </g>
      </g>

      <!-- Wave -->
      <g v-else-if="art.motif === 'wave'">
        <g fill="none" :stroke="art.accent" stroke-linecap="round">
          <path
            d="M-10 220c36-62 72-62 108 0s72 62 108 0 72-62 108 0"
            stroke-width="1.6"
            opacity="0.6"
          />
          <path
            d="M-10 252c36-62 72-62 108 0s72 62 108 0 72-62 108 0"
            stroke-width="1"
            opacity="0.36"
          />
          <path
            d="M-10 284c36-62 72-62 108 0s72 62 108 0 72-62 108 0"
            stroke-width="0.7"
            opacity="0.22"
          />
          <path
            d="M-10 188c36-62 72-62 108 0s72 62 108 0 72-62 108 0"
            stroke-width="0.7"
            opacity="0.22"
          />
        </g>
        <circle cx="150" cy="236" r="62" :fill="art.glow" opacity="0.24" />
        <circle cx="150" cy="236" r="96" fill="none" :stroke="art.accent" stroke-width="0.6" opacity="0.2" />
      </g>

      <!-- Paper -->
      <g v-else-if="art.motif === 'paper'">
        <circle cx="150" cy="240" r="94" :fill="art.glow" opacity="0.24" />
        <g fill="none" :stroke="art.accent" stroke-width="1.1" opacity="0.5">
          <rect x="48" y="124" width="128" height="128" transform="rotate(18 112 188)" />
          <rect x="118" y="196" width="112" height="112" transform="rotate(-14 174 252)" />
          <path d="M84 152h64l-32 62z" />
          <path d="M150 258l62-18-14 62z" />
        </g>
        <path d="M84 152l32 62 32-62" fill="none" :stroke="art.accent" stroke-width="0.7" opacity="0.3" />
      </g>

      <!-- Train -->
      <g v-else-if="art.motif === 'train'">
        <circle cx="150" cy="210" r="52" :fill="art.glow" opacity="0.45" />
        <circle cx="150" cy="210" r="70" fill="none" :stroke="art.accent" stroke-width="0.8" opacity="0.25" />
        <g :stroke="art.accent" stroke-width="1" opacity="0.36">
          <path d="M30 452 136 214M270 452 164 214M96 452 143 214M204 452 157 214" />
          <path v-for="i in 7" :key="i" :d="`M${46 + i * 26} ${432 - i * 24} H${254 - i * 26}`" />
        </g>
        <rect x="128" y="196" width="44" height="30" rx="7" :fill="art.accent" opacity="0.22" />
      </g>
    </svg>

    <div class="poster-top">
      <span>Nextrow original</span>
      <span class="cert">{{ movie.certificate }}</span>
    </div>

    <div class="poster-body">
      <h3 class="poster-title">{{ movie.title }}</h3>
      <p class="poster-tagline">{{ art.tagline }}</p>
      <div class="poster-bottom">
        <span>{{ languageLine }}</span>
        <span>{{ year }}</span>
      </div>
    </div>
  </div>
</template>
