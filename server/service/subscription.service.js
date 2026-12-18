const stripe = require('../config/stripe')
const User = require('../model/user.modal')
const {
    pickCurrentSubscription,
    buildSubscriptionRecord,
    hasAccess
} = require('../utils/subscription')

// Prices created by `npm run seed:stripe`. When they exist only they are
// offered, so other products in the same Stripe account do not leak into the
// plan picker.
const PLAN_LOOKUP_KEYS = ['netflix_basic_monthly', 'netflix_standard_monthly', 'netflix_premium_monthly']

// CLIENT_URL may list several origins for CORS; redirects go to the first
const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '')
const successUrl = () => process.env.STRIPE_SUCCESS_URL || `${clientUrl()}/subscription/success`
const cancelUrl = () => process.env.STRIPE_CANCEL_URL || `${clientUrl()}/subscription/cancel`
const portalReturnUrl = () => process.env.STRIPE_PORTAL_RETURN_URL || `${clientUrl()}/account`

// Stripe substitutes the placeholder when it redirects, which is what lets the
// success page ask the server to confirm the checkout it just came back from.
const appendSessionId = (url) => `${url}${url.includes('?') ? '&' : '?'}session_id={CHECKOUT_SESSION_ID}`

const list = async () => {
    const seeded = await stripe.prices.list({
        active: true,
        lookup_keys: PLAN_LOOKUP_KEYS,
        expand: ['data.product']
    })
    if (seeded.data.length > 0) return seeded

    return stripe.prices.list({
        active: true,
        type: 'recurring',
        limit: 10,
        expand: ['data.product']
    })
}

const getPrice = async (priceId) => {
    return stripe.prices.retrieve(priceId, { expand: ['product'] })
}

const createCheckoutSession = async (user, priceId) => {
    return stripe.checkout.sessions.create({
        mode: 'subscription',
        customer: user.stripeCustomerId,
        client_reference_id: String(user._id),
        line_items: [{ price: priceId, quantity: 1 }],
        allow_promotion_codes: true,
        billing_address_collection: 'auto',
        metadata: { userId: String(user._id) },
        subscription_data: { metadata: { userId: String(user._id) } },
        success_url: appendSessionId(successUrl()),
        cancel_url: cancelUrl()
    })
}

const getCheckoutSession = async (sessionId) => {
    // items (and their prices) come back inline on the expanded subscription
    return stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['subscription', 'subscription.default_payment_method']
    })
}

const listCustomerSubscriptions = async (customerId) => {
    // 'all' because Stripe filters by a single status and several count here;
    // the high limit keeps a long tail of cancelled subscriptions from pushing a
    // live one off the page
    return stripe.subscriptions.list({
        customer: customerId,
        status: 'all',
        limit: 100,
        expand: ['data.default_payment_method']
    })
}

const productNames = new Map()

const getProductName = async (price) => {
    if (!price) return null
    if (price.nickname) return price.nickname
    const product = price.product
    if (!product) return null
    if (typeof product === 'object') return product.name ?? null
    if (productNames.has(product)) return productNames.get(product)
    const fetched = await stripe.products.retrieve(product).catch(() => null)
    const name = fetched?.name ?? null
    if (name) productNames.set(product, name)
    return name
}

const toRecord = async (subscription, checkoutSessionId = null) => {
    const planName = await getProductName(subscription.items?.data?.[0]?.price)
    return buildSubscriptionRecord(subscription, planName, checkoutSessionId)
}

/**
 * Re-reads every subscription of the user's Stripe customer and stores the
 * result. All paths that learn something changed (webhooks, the checkout
 * confirmation, the account page) end here, so the stored snapshot is always a
 * copy of what Stripe says rather than of what an event payload said, and events
 * arriving out of order cannot leave a stale state behind.
 */
const syncUser = async (user) => {
    if (!user?.stripeCustomerId) return user

    const { data } = await listCustomerSubscriptions(user.stripeCustomerId)
    const previous = new Map((user.subscriptions ?? []).map((item) => [item.subscriptionId, item]))

    const history = await Promise.all(data.map(async (subscription) => {
        const record = await toRecord(subscription)
        const checkoutSessionId = previous.get(subscription.id)?.checkoutSessionId
        if (checkoutSessionId) record.checkoutSessionId = checkoutSessionId
        record.syncedAt = new Date()
        return record
    }))

    const current = pickCurrentSubscription(data)
    const currentRecord = current ? history.find((item) => item.subscriptionId === current.id) : null

    const updated = await User.findByIdAndUpdate(
        user._id,
        currentRecord
            ? { $set: { subscription: currentRecord, subscriptions: history } }
            : { $set: { subscriptions: history }, $unset: { subscription: 1 } },
        { new: true }
    )
    return updated
}

const syncCustomer = async (customerId) => {
    const user = await User.findOne({ stripeCustomerId: customerId })
    if (!user) return null
    return syncUser(user)
}

const recordCheckoutSession = async (userId, subscriptionId, checkoutSessionId) => {
    await User.updateOne(
        { _id: userId, 'subscriptions.subscriptionId': subscriptionId },
        { $set: { 'subscriptions.$.checkoutSessionId': checkoutSessionId } }
    )
}

/**
 * Builds the portal deep link for one task, so "Cancel membership" opens the
 * cancellation screen rather than the portal home. Returns undefined for the
 * plain portal.
 */
const portalFlow = (flow, subscriptionId) => {
    const afterCompletion = { type: 'redirect', redirect: { return_url: portalReturnUrl() } }
    switch (flow) {
        case 'payment_method':
            return { type: 'payment_method_update', after_completion: afterCompletion }
        case 'cancel':
            if (!subscriptionId) return undefined
            return { type: 'subscription_cancel', subscription_cancel: { subscription: subscriptionId }, after_completion: afterCompletion }
        case 'change_plan':
            if (!subscriptionId) return undefined
            return { type: 'subscription_update', subscription_update: { subscription: subscriptionId }, after_completion: afterCompletion }
        default:
            return undefined
    }
}

const createPortalSession = async (customerId, { flow, subscriptionId } = {}) => {
    const params = {
        customer: customerId,
        return_url: portalReturnUrl()
    }
    const flowData = portalFlow(flow, subscriptionId)
    if (flowData) params.flow_data = flowData
    // set by `npm run seed:stripe`; without it the dashboard's default portal
    // configuration is used
    if (process.env.STRIPE_PORTAL_CONFIGURATION_ID) {
        params.configuration = process.env.STRIPE_PORTAL_CONFIGURATION_ID
    }
    return stripe.billingPortal.sessions.create(params)
}

const listInvoices = async (customerId) => {
    const invoices = await stripe.invoices.list({ customer: customerId, limit: 12 })
    return invoices.data
        .filter((invoice) => invoice.status !== 'draft')
        .map((invoice) => ({
            id: invoice.id,
            number: invoice.number,
            status: invoice.status,
            amount: invoice.status === 'paid' ? invoice.amount_paid : invoice.amount_due,
            currency: invoice.currency,
            createdAt: new Date(invoice.created * 1000),
            description: invoice.lines?.data?.[0]?.description ?? null,
            hostedInvoiceUrl: invoice.hosted_invoice_url,
            invoicePdf: invoice.invoice_pdf
        }))
}

const constructWebhookEvent = (rawBody, signature) => {
    return stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET)
}

/**
 * What the client needs to decide where a user may go.
 */
const describeAccess = (record) => ({
    isSubscribed: hasAccess(record),
    subscription: record ?? null
})

module.exports = {
    PLAN_LOOKUP_KEYS,
    list,
    getPrice,
    createCheckoutSession,
    getCheckoutSession,
    listCustomerSubscriptions,
    toRecord,
    syncUser,
    syncCustomer,
    recordCheckoutSession,
    createPortalSession,
    listInvoices,
    constructWebhookEvent,
    describeAccess
}
