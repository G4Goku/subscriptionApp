// Pure helpers for reading Stripe subscription objects. Kept free of I/O so the
// access rules can be unit tested without Stripe or MongoDB.

// statuses that unlock the catalogue
const ACCESS_STATUSES = ['active', 'trialing']

// statuses that mean the customer already has a plan and must manage it in the
// billing portal instead of buying a second one
const BLOCKING_STATUSES = ['active', 'trialing', 'past_due', 'unpaid', 'paused']

// a trial or a fully discounted plan completes checkout without a charge
const SETTLED_PAYMENT_STATUSES = ['paid', 'no_payment_required']

// how long after the period end access survives while the renewal webhook or a
// resync catches up; Stripe retries a renewal for a while before it gives up
const ACCESS_GRACE_MS = 60 * 60 * 1000

const toDate = (seconds) => (seconds ? new Date(seconds * 1000) : null)

const priority = (status) => {
    if (ACCESS_STATUSES.includes(status)) return 0
    if (BLOCKING_STATUSES.includes(status)) return 1
    return 2
}

/**
 * Picks the one subscription that describes the customer right now: a live one
 * first, then one that is in trouble, then the most recently created.
 */
const pickCurrentSubscription = (subscriptions = []) => {
    if (!subscriptions.length) return null
    return [...subscriptions].sort((a, b) => {
        const byPriority = priority(a.status) - priority(b.status)
        if (byPriority !== 0) return byPriority
        return (b.created ?? 0) - (a.created ?? 0)
    })[0]
}

const describePaymentMethod = (paymentMethod) => {
    if (!paymentMethod || typeof paymentMethod === 'string') return null
    const card = paymentMethod.card
    if (!card) return { type: paymentMethod.type }
    return {
        type: 'card',
        brand: card.brand,
        last4: card.last4,
        expMonth: card.exp_month,
        expYear: card.exp_year
    }
}

/**
 * Flattens a Stripe subscription into the record stored on the user and sent
 * to the client.
 */
const buildSubscriptionRecord = (subscription, planName = null, checkoutSessionId = null) => {
    const item = subscription?.items?.data?.[0]
    const price = item?.price
    const record = {
        subscriptionId: subscription.id,
        priceId: price?.id ?? null,
        productId: typeof price?.product === 'string' ? price.product : price?.product?.id ?? null,
        planName: planName ?? price?.nickname ?? null,
        amount: price?.unit_amount ?? null,
        currency: price?.currency ?? null,
        interval: price?.recurring?.interval ?? null,
        status: subscription.status,
        // newer API versions moved the period onto the subscription item
        currentPeriodEnd: toDate(subscription.current_period_end ?? item?.current_period_end),
        cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
        cancelAt: toDate(subscription.cancel_at),
        canceledAt: toDate(subscription.canceled_at),
        trialEnd: toDate(subscription.trial_end),
        paymentMethod: describePaymentMethod(subscription.default_payment_method)
    }
    if (checkoutSessionId) record.checkoutSessionId = checkoutSessionId
    return record
}

/**
 * The single access rule used by the API and reported to the client.
 */
const hasAccess = (record, now = Date.now()) => {
    if (!record || !ACCESS_STATUSES.includes(record.status)) return false
    if (!record.currentPeriodEnd) return true
    return new Date(record.currentPeriodEnd).getTime() + ACCESS_GRACE_MS > now
}

module.exports = {
    ACCESS_STATUSES,
    BLOCKING_STATUSES,
    SETTLED_PAYMENT_STATUSES,
    pickCurrentSubscription,
    buildSubscriptionRecord,
    describePaymentMethod,
    hasAccess
}
