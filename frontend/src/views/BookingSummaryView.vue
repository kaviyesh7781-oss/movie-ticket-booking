<script setup>
import { computed, reactive, ref } from 'vue'
import MoviePoster from '../components/MoviePoster.vue'
import { booking } from '../stores/booking'
import { CONVENIENCE_FEE_PER_SEAT } from '../constants'
import { formatISODate, formatTime, money, plural } from '../utils/format'

const movie = computed(() => booking.movie)
const show = computed(() => booking.state.show)
const theatre = computed(() => booking.theatre)
const seats = computed(() => booking.state.seats)
const count = computed(() => booking.seatCount)
const paying = computed(() => booking.state.paying)
const paymentError = computed(() => booking.state.paymentError)

const errors = reactive({ name: '', email: '', phone: '', terms: '' })
const agree = ref(true)

const paymentMethods = [
  {
    id: 'upi',
    title: 'UPI',
    description: 'Google Pay, PhonePe, Paytm and more',
    icon: 'bolt',
  },
  {
    id: 'card',
    title: 'Credit / debit card',
    description: 'Visa, Mastercard, RuPay',
    icon: 'card',
  },
  {
    id: 'netbanking',
    title: 'Netbanking',
    description: 'All major Indian banks',
    icon: 'bank',
  },
]

const paymentLabel = computed(
  () => paymentMethods.find((method) => method.id === booking.state.payment)?.title ?? 'UPI',
)

function onField(field, value) {
  booking.updateCustomer(field, value)
  errors[field] = ''
}

function validateField(field) {
  const value = booking.state.customer[field].trim()

  if (field === 'name') {
    errors.name = value.length >= 2 ? '' : 'Enter your full name.'
  }

  if (field === 'email') {
    errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
      ? ''
      : 'Enter a valid email address.'
  }

  if (field === 'phone') {
    const digits = value.replace(/\D/g, '')
    errors.phone = /^[6-9]\d{9}$/.test(digits)
      ? ''
      : 'Enter a valid 10-digit mobile number.'
  }
}

function validate() {
  validateField('name')
  validateField('email')
  validateField('phone')
  errors.terms = agree.value ? '' : 'Please accept the cancellation policy to continue.'
  return !errors.name && !errors.email && !errors.phone && !errors.terms
}

async function pay() {
  if (paying.value) return
  if (!validate()) {
    booking.showToast('Please check your details and try again.', 'error')
    return
  }
  await booking.pay()
}
</script>

<template>
  <div class="container">
    <button type="button" class="back-link" @click="booking.goToStep(3)">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M19 12H5m6 6-6-6 6-6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      Back to seats
    </button>

    <template v-if="movie && show && seats.length">
      <div class="page-head">
        <div>
          <h1 class="page-title">Almost there</h1>
          <p class="page-sub">
            {{ count }} {{ plural(count, 'ticket') }} · {{ movie.title }} ·
            {{ formatISODate(booking.state.date) }}, {{ formatTime(show.time) }}
          </p>
        </div>
      </div>

      <div class="checkout-layout">
        <form class="panel form-card" novalidate @submit.prevent="pay">
          <section class="form-section" aria-labelledby="contact-heading">
            <div class="form-section-head">
              <span class="form-step" aria-hidden="true">1</span>
              <h2 id="contact-heading">Contact details</h2>
              <p>For your e-ticket</p>
            </div>

            <div class="form-grid">
              <div class="field full" :class="{ 'has-error': errors.name }">
                <label for="customer-name">Full name</label>
                <input
                  id="customer-name"
                  :value="booking.state.customer.name"
                  type="text"
                  placeholder="e.g. Riya Sharma"
                  autocomplete="name"
                  @input="onField('name', $event.target.value)"
                  @blur="validateField('name')"
                />
                <span v-if="errors.name" class="field-error">{{ errors.name }}</span>
              </div>

              <div class="field" :class="{ 'has-error': errors.email }">
                <label for="customer-email">Email</label>
                <input
                  id="customer-email"
                  :value="booking.state.customer.email"
                  type="email"
                  placeholder="you@example.com"
                  autocomplete="email"
                  @input="onField('email', $event.target.value)"
                  @blur="validateField('email')"
                />
                <span v-if="errors.email" class="field-error">{{ errors.email }}</span>
              </div>

              <div class="field" :class="{ 'has-error': errors.phone }">
                <label for="customer-phone">Mobile number</label>
                <input
                  id="customer-phone"
                  :value="booking.state.customer.phone"
                  type="tel"
                  maxlength="10"
                  placeholder="10-digit number"
                  autocomplete="tel"
                  @input="onField('phone', $event.target.value)"
                  @blur="validateField('phone')"
                />
                <span v-if="errors.phone" class="field-error">{{ errors.phone }}</span>
              </div>
            </div>
          </section>

          <section class="form-section" aria-labelledby="payment-heading">
            <div class="form-section-head">
              <span class="form-step" aria-hidden="true">2</span>
              <h2 id="payment-heading">Payment method</h2>
            </div>

            <div class="payment-options" role="radiogroup" aria-labelledby="payment-heading">
              <label
                v-for="method in paymentMethods"
                :key="method.id"
                class="payment-option"
                :class="{ 'is-active': booking.state.payment === method.id }"
              >
                <input
                  type="radio"
                  name="payment"
                  :value="method.id"
                  :checked="booking.state.payment === method.id"
                  @change="booking.setPayment(method.id)"
                />
                <span class="payment-icon" aria-hidden="true">
                  <svg v-if="method.icon === 'bolt'" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
                  </svg>
                  <svg
                    v-else-if="method.icon === 'card'"
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" stroke-width="1.7" />
                    <path d="M3 10h18" stroke="currentColor" stroke-width="1.7" />
                  </svg>
                  <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 9.5 12 4l8 5.5M5 10h14M6.5 10v8M10 10v8M14 10v8M17.5 10v8M4 20h16"
                      stroke="currentColor"
                      stroke-width="1.6"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </span>
                <span class="payment-copy">
                  <strong>{{ method.title }}</strong>
                  <span>{{ method.description }}</span>
                </span>
                <span class="payment-radio" aria-hidden="true" />
              </label>
            </div>

            <label class="check-row">
              <input v-model="agree" type="checkbox" @change="errors.terms = ''" />
              <span>
                I agree to the cancellation policy and understand that convenience fees are
                non-refundable.
              </span>
            </label>
            <span v-if="errors.terms" class="field-error">{{ errors.terms }}</span>

            <div class="demo-note">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6" />
                <path d="M12 11v5M12 8v.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
              </svg>
              <span>
                Payments are verified on the server. Razorpay test mode is used when configured;
                otherwise a local mock gateway confirms the order without moving real money.
              </span>
            </div>

            <div v-if="paymentError" class="form-alert" role="alert">
              {{ paymentError }}
            </div>
          </section>
        </form>

        <aside class="summary-card" aria-label="Order summary">
          <div class="summary-title">
            Order summary
            <span>{{ count }} {{ plural(count, 'ticket') }}</span>
          </div>

          <div class="summary-movie">
            <div class="summary-movie-poster">
              <MoviePoster :movie="movie" />
            </div>
            <div>
              <h3>{{ movie.title }}</h3>
              <p>
                {{ movie.certificate }} · {{ movie.genres.join(' · ') }}<br />
                {{ movie.languages.join(', ') }}
              </p>
            </div>
          </div>

          <dl class="summary-details">
            <div class="summary-detail">
              <dt>Venue</dt>
              <dd>{{ theatre?.name }}, {{ theatre?.area }}</dd>
            </div>
            <div class="summary-detail">
              <dt>Date</dt>
              <dd>{{ formatISODate(booking.state.date) }}</dd>
            </div>
            <div class="summary-detail">
              <dt>Showtime</dt>
              <dd>{{ formatTime(show.time) }} · {{ show.format }}</dd>
            </div>
            <div class="summary-detail">
              <dt>Seats</dt>
              <dd>
                <div class="seat-chips">
                  <span v-for="seat in seats" :key="seat.id" class="seat-chip">{{ seat.id }}</span>
                </div>
              </dd>
            </div>
            <div class="summary-detail">
              <dt>Paying via</dt>
              <dd>{{ paymentLabel }}</dd>
            </div>
          </dl>

          <div class="bill">
            <div class="bill-row">
              <span>Tickets ({{ count }})</span>
              <span>{{ money(booking.subtotal) }}</span>
            </div>
            <div class="bill-row bill-fee">
              <span>Convenience fee ({{ money(CONVENIENCE_FEE_PER_SEAT) }} × {{ count }})</span>
              <span>{{ money(booking.convenienceFee) }}</span>
            </div>
            <div class="bill-row bill-fee">
              <span>GST ({{ booking.pricing.gstPercent }}%)</span>
              <span>{{ money(booking.gstAmount) }}</span>
            </div>
          </div>

          <div class="bill-total">
            <span>Total payable</span>
            <strong>{{ money(booking.total) }}</strong>
          </div>

          <button
            type="button"
            class="btn btn-primary btn-block btn-pay"
            :disabled="paying"
            @click="pay"
          >
            <span v-if="paying" class="spinner" aria-hidden="true" />
            {{ paying ? 'Processing…' : `Pay ${money(booking.total)}` }}
          </button>

          <p class="secure-note">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="4.5" y="10" width="15" height="10" rx="2.5" stroke="currentColor" stroke-width="1.7" />
              <path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="currentColor" stroke-width="1.7" />
            </svg>
            Secure demo checkout · no card data collected
          </p>
        </aside>
      </div>

      <div class="mobile-cta">
        <div class="mobile-cta-total">
          <span>Total payable</span>
          <strong>{{ money(booking.total) }}</strong>
        </div>
        <button type="button" class="btn btn-primary" :disabled="paying" @click="pay">
          <span v-if="paying" class="spinner" aria-hidden="true" />
          {{ paying ? 'Processing…' : 'Pay now' }}
        </button>
      </div>
    </template>

    <div v-else class="empty-state">
      <h3>Your seat selection is empty</h3>
      <p>Head back and pick at least one seat to check out.</p>
      <button type="button" class="btn btn-primary" @click="booking.goToStep(1)">
        Browse movies
      </button>
    </div>
  </div>
</template>
