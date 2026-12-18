const constants = require('../utils/constants')
const subscriptionService = require('../service/subscription.service')
const { BLOCKING_STATUSES, SETTLED_PAYMENT_STATUSES } = require('../utils/subscription')

// The events that can change whether a customer may watch. Each one only tells
// the server which customer to resync; the state itself is re-read from Stripe.
const SYNC_EVENTS = new Set([
    'checkout.session.completed',
    'checkout.session.async_payment_succeeded',
    'checkout.session.async_payment_failed',
    'customer.subscription.created',
    'customer.subscription.updated',
    'customer.subscription.deleted',
    'customer.subscription.paused',
    'customer.subscription.resumed',
    'invoice.paid',
    'invoice.payment_failed'
])

const customerIdOf = (object) => (typeof object?.customer === 'string' ? object.customer : object?.customer?.id)

const listPrices = async (req, res) => {
    try {
        const prices = await subscriptionService.list()
        if (!prices?.data?.length) return res.status(404).send({ message: constants.PRICE_LIST_FAILED })
        // cheapest plan first, so the UI can lay the tiers out left to right
        const sortedPrices = [...prices.data].sort((a, b) => a.unit_amount - b.unit_amount)
        return res.status(200).send({ prices: sortedPrices, message: constants.PRICE_LIST_SUCCESS })
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}

const createSubscription = async (req, res) => {
    try {
        const user = req.user
        const priceId = req.body.priceId
        if (!priceId) return res.status(400).send({ message: constants.PRICE_ID_REQUIRED })
        if (!user.stripeCustomerId) return res.status(400).send({ message: constants.STRIPE_CUSTOMER_MISSING })

        // never hand an unchecked id straight to checkout
        const price = await subscriptionService.getPrice(priceId).catch(() => null)
        if (!price || !price.active || price.type !== 'recurring') {
            return res.status(400).send({ message: constants.INVALID_PRICE })
        }

        // a second checkout would bill an existing subscriber twice; plan changes
        // and failed payments are handled in the billing portal instead
        const existing = await subscriptionService.listCustomerSubscriptions(user.stripeCustomerId)
        const blocking = (existing?.data ?? []).find((item) => BLOCKING_STATUSES.includes(item.status))
        if (blocking) {
            return res.status(409).send({ status: blocking.status, message: constants.SUBSCRIPTION_ALREADY_ACTIVE })
        }

        const session = await subscriptionService.createCheckoutSession(user, priceId)
        if (!session?.url) return res.status(400).send({ message: constants.SUBSCRIPTION_FAILED })
        return res.status(200).send({
            sessionId: session.id,
            url: session.url,
            message: constants.SUBSCRIPTION_SUCCESS
        })
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}

/**
 * Called by the success page with the session_id Stripe redirected back with.
 * The session is re-fetched from Stripe rather than trusted from the client, so
 * only a checkout Stripe reports as paid is recorded. This also makes the flow
 * work when webhooks are not forwarded to a local server.
 */
const confirmSubscription = async (req, res) => {
    try {
        const user = req.user
        const sessionId = req.body.sessionId
        if (!sessionId) return res.status(400).send({ message: constants.SESSION_ID_REQUIRED })

        const session = await subscriptionService.getCheckoutSession(sessionId).catch(() => null)
        if (!session) return res.status(400).send({ message: constants.SUBSCRIPTION_SESSION_INVALID })

        if (customerIdOf(session) !== user.stripeCustomerId) {
            return res.status(403).send({ message: constants.SUBSCRIPTION_SESSION_MISMATCH })
        }
        if (session.status !== 'complete' || !SETTLED_PAYMENT_STATUSES.includes(session.payment_status)) {
            return res.status(402).send({ message: constants.SUBSCRIPTION_NOT_COMPLETED })
        }

        const subscription = session.subscription
        if (!subscription || typeof subscription === 'string') {
            return res.status(400).send({ message: constants.SUBSCRIPTION_SESSION_INVALID })
        }

        const updated = await subscriptionService.syncUser(user)
        await subscriptionService.recordCheckoutSession(user._id, subscription.id, session.id)

        const record = await subscriptionService.toRecord(subscription, session.id)
        return res.status(200).send({
            ...subscriptionService.describeAccess(updated?.subscription),
            confirmed: record,
            message: constants.SUBSCRIPTION_CONFIRMED
        })
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}

/**
 * Live status: resyncs from Stripe before answering, so the account page shows a
 * plan change or cancellation made in the billing portal straight away.
 */
const getSubscriptionStatus = async (req, res) => {
    try {
        const updated = await subscriptionService.syncUser(req.user)
        return res.status(200).send({
            ...subscriptionService.describeAccess(updated?.subscription),
            message: constants.SUBSCRIPTION_STATUS_SUCCESS
        })
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}

const createPortalSession = async (req, res) => {
    try {
        const user = req.user
        if (!user.stripeCustomerId) return res.status(400).send({ message: constants.STRIPE_CUSTOMER_MISSING })
        // a cancel or plan change only makes sense for a plan that is still live
        const subscriptionId = ['active', 'trialing', 'past_due'].includes(user.subscription?.status)
            ? user.subscription.subscriptionId
            : null
        const session = await subscriptionService.createPortalSession(user.stripeCustomerId, {
            flow: req.body?.flow,
            subscriptionId
        })
        return res.status(200).send({ url: session.url })
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}

const listInvoices = async (req, res) => {
    try {
        const user = req.user
        if (!user.stripeCustomerId) return res.status(200).send({ invoices: [] })
        const invoices = await subscriptionService.listInvoices(user.stripeCustomerId)
        return res.status(200).send({ invoices })
    } catch (error) {
        return res.status(500).send({ message: error.message })
    }
}

/**
 * Stripe → server. Mounted with a raw body parser, because the signature is
 * computed over the exact bytes Stripe sent.
 */
const handleWebhook = async (req, res) => {
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
        return res.status(500).send({ message: constants.WEBHOOK_NOT_CONFIGURED })
    }

    let event
    try {
        event = subscriptionService.constructWebhookEvent(req.body, req.header('stripe-signature'))
    } catch (error) {
        return res.status(400).send({ message: `${constants.WEBHOOK_SIGNATURE_INVALID}: ${error.message}` })
    }

    if (!SYNC_EVENTS.has(event.type)) return res.status(200).send({ received: true, ignored: true })

    try {
        const customerId = customerIdOf(event.data.object)
        if (customerId) await subscriptionService.syncCustomer(customerId)
        console.log(`webhook ${event.type} synced customer ${customerId}`)
        return res.status(200).send({ received: true })
    } catch (error) {
        // a non-2xx response makes Stripe retry the delivery later
        console.error(`webhook ${event.type} failed:`, error.message)
        return res.status(500).send({ message: error.message })
    }
}

module.exports = {
    listPrices,
    createSubscription,
    confirmSubscription,
    getSubscriptionStatus,
    createPortalSession,
    listInvoices,
    handleWebhook
}
