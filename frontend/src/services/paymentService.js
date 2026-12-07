import { api } from './api'

let razorpayScriptPromise = null

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true)
  if (razorpayScriptPromise) return razorpayScriptPromise

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => reject(new Error('Could not load the Razorpay checkout script.'))
    document.body.appendChild(script)
  })
  return razorpayScriptPromise
}

export const paymentService = {
  async createOrder(bookingId) {
    const response = await api.post('/payments/create-order', { bookingId })
    return response.data
  },

  async verify(payload) {
    const response = await api.post('/payments/verify', payload)
    return response.data
  },

  async status(paymentId) {
    const response = await api.get(`/payments/${paymentId}/status`)
    return response.data
  },

  async payWithRazorpay(order, { bookingReference, customer }) {
    await loadRazorpayScript()
    return new Promise((resolve, reject) => {
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'NEXTROW',
        description: `Booking ${bookingReference}`,
        order_id: order.id,
        prefill: {
          name: customer?.name || undefined,
          email: customer?.email || undefined,
          contact: customer?.phone || undefined,
        },
        theme: { color: '#ff3b6b' },
        handler: (response) =>
          resolve({
            gatewayOrderId: response.razorpay_order_id,
            gatewayPaymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          }),
        modal: {
          ondismiss: () => reject(new Error('Payment was cancelled before completion.')),
        },
      })
      checkout.on('payment.failed', (response) => {
        reject(
          new Error(
            response?.error?.description || 'The payment failed. No amount was captured.',
          ),
        )
      })
      checkout.open()
    })
  },

  loadRazorpayScript,
}

export default paymentService
