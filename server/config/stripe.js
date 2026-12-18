require('dotenv').config()
const Stripe = require('stripe')

// One configured client for the whole server. The API version is pinned so a
// change to the account's default version cannot change the shapes this code
// reads.
const stripe = Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: '2023-10-16',
    appInfo: { name: 'netflix-clone-subscriptions' }
})

module.exports = stripe
