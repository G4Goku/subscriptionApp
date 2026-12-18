const mongoose = require('mongoose')
const Schema = mongoose.Schema

const paymentMethodSchema = new Schema({
    type: String,
    brand: String,
    last4: String,
    expMonth: Number,
    expYear: Number
}, { _id: false })

// A snapshot of a Stripe subscription. Stripe stays the source of truth: the
// snapshot is refreshed by webhooks, by the checkout confirmation and whenever
// the account page asks for the live status.
const subscriptionSchema = new Schema({
    subscriptionId: {
        type: String,
        required: true
    },
    checkoutSessionId: String,
    priceId: String,
    productId: String,
    planName: String,
    amount: Number,
    currency: String,
    interval: String,
    status: String,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: Boolean,
    cancelAt: Date,
    canceledAt: Date,
    trialEnd: Date,
    paymentMethod: paymentMethodSchema,
    syncedAt: {
        type: Date,
        default: Date.now
    }
}, { _id: false })

const myListItemSchema = new Schema({
    tmdbId: {
        type: Number,
        required: true
    },
    mediaType: {
        type: String,
        enum: ['movie', 'tv'],
        required: true
    },
    title: String,
    posterPath: String,
    backdropPath: String,
    addedAt: {
        type: Date,
        default: Date.now
    }
}, { _id: false })

const userSchema = new Schema({
    userName: {
        type: String,
        required: true,
        trim: true,
        minLength: 2,
        maxLength: 30
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    stripeCustomerId: {
        type: String,
        index: true
    },
    isAdmin: {
        type: Boolean,
        default: false
    },
    // the subscription that decides access right now
    subscription: subscriptionSchema,
    // every subscription this account has had, latest state of each
    subscriptions: [subscriptionSchema],
    myList: [myListItemSchema]
}, { timestamps: true })

const Users = mongoose.model('User', userSchema)

module.exports = Users
