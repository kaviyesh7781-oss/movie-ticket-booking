<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { booking } from '../stores/booking'

const form = reactive({ name: '', email: '', phone: '', password: '' })
const errors = reactive({ name: '', email: '', phone: '', password: '' })
const submitting = ref(false)

const isRegister = computed(() => booking.state.authMode === 'register')
const open = computed(() => booking.state.authOpen)

function reset() {
  const user = booking.state.user
  form.name = user?.name ?? ''
  form.email = user?.email ?? ''
  form.phone = user?.phone ?? ''
  form.password = ''
  errors.name = ''
  errors.email = ''
  errors.phone = ''
  errors.password = ''
}

watch(open, (value) => {
  if (value) reset()
})

function onKeydown(event) {
  if (event.key === 'Escape' && open.value) booking.closeAuth()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})

watch(open, (value) => {
  document.body.style.overflow = value ? 'hidden' : ''
})

function validate() {
  const name = form.name.trim()
  const email = form.email.trim()
  const digits = form.phone.replace(/\D/g, '')

  errors.name = !isRegister.value || name.length >= 2 ? '' : 'Enter your full name.'
  errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'Enter a valid email address.'
  errors.phone =
    !isRegister.value || /^[6-9]\d{9}$/.test(digits)
      ? ''
      : 'Enter a valid 10-digit mobile number.'
  errors.password = form.password.length >= 8 ? '' : 'Use at least 8 characters.'

  return !errors.name && !errors.email && !errors.phone && !errors.password
}

async function submit() {
  if (submitting.value) return
  if (!validate()) return
  submitting.value = true
  try {
    const ok = await booking.submitAuth({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.replace(/\D/g, ''),
      password: form.password,
    })
    if (ok) reset()
  } finally {
    submitting.value = false
  }
}

function switchMode(mode) {
  booking.setAuthMode(mode)
  errors.name = ''
  errors.email = ''
  errors.phone = ''
  errors.password = ''
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="open"
        class="modal-backdrop"
        role="presentation"
        @click.self="booking.closeAuth()"
      >
        <div class="modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <div class="modal-head">
            <div>
              <h2 id="auth-title">{{ isRegister ? 'Create your account' : 'Welcome back' }}</h2>
              <p>
                {{ isRegister ? 'One account for every booking.' : 'Sign in to hold seats and pay.' }}
              </p>
            </div>
            <button
              type="button"
              class="modal-close"
              aria-label="Close sign in"
              @click="booking.closeAuth()"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6 6 18"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>

          <div class="auth-tabs" role="tablist" aria-label="Account access">
            <button
              type="button"
              role="tab"
              :aria-selected="!isRegister"
              :class="{ 'is-active': !isRegister }"
              @click="switchMode('login')"
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="isRegister"
              :class="{ 'is-active': isRegister }"
              @click="switchMode('register')"
            >
              Register
            </button>
          </div>

          <form class="modal-body auth-form" novalidate @submit.prevent="submit">
            <div v-if="isRegister" class="field" :class="{ 'has-error': errors.name }">
              <label for="auth-name">Full name</label>
              <input
                id="auth-name"
                v-model="form.name"
                type="text"
                autocomplete="name"
                placeholder="e.g. Riya Sharma"
              />
              <span v-if="errors.name" class="field-error">{{ errors.name }}</span>
            </div>

            <div class="field" :class="{ 'has-error': errors.email }">
              <label for="auth-email">Email</label>
              <input
                id="auth-email"
                v-model="form.email"
                type="email"
                autocomplete="email"
                placeholder="you@example.com"
              />
              <span v-if="errors.email" class="field-error">{{ errors.email }}</span>
            </div>

            <div v-if="isRegister" class="field" :class="{ 'has-error': errors.phone }">
              <label for="auth-phone">Mobile number</label>
              <input
                id="auth-phone"
                v-model="form.phone"
                type="tel"
                maxlength="10"
                autocomplete="tel"
                placeholder="10-digit number"
              />
              <span v-if="errors.phone" class="field-error">{{ errors.phone }}</span>
            </div>

            <div class="field" :class="{ 'has-error': errors.password }">
              <label for="auth-password">Password</label>
              <input
                id="auth-password"
                v-model="form.password"
                type="password"
                :autocomplete="isRegister ? 'new-password' : 'current-password'"
                placeholder="At least 8 characters"
              />
              <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
            </div>

            <div v-if="booking.state.authError" class="form-alert" role="alert">
              {{ booking.state.authError }}
            </div>

            <button
              type="submit"
              class="btn btn-primary btn-block"
              :disabled="submitting || booking.state.authSubmitting"
            >
              <span
                v-if="submitting || booking.state.authSubmitting"
                class="spinner"
                aria-hidden="true"
              />
              {{ isRegister ? 'Create account' : 'Sign in' }}
            </button>

            <p class="auth-demo">
              Demo accounts — user@nextrow.dev / User@12345 · admin@nextrow.dev / Admin@12345
            </p>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
