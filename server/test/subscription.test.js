const test = require('node:test')
const assert = require('node:assert/strict')
const {
    pickCurrentSubscription,
    buildSubscriptionRecord,
    hasAccess
} = require('../utils/subscription')

const DAY = 24 * 60 * 60 * 1000
const now = Date.UTC(2026, 0, 15)

test('hasAccess allows active and trialing plans inside the period', () => {
    const periodEnd = new Date(now + 10 * DAY)
    assert.equal(hasAccess({ status: 'active', currentPeriodEnd: periodEnd }, now), true)
    assert.equal(hasAccess({ status: 'trialing', currentPeriodEnd: periodEnd }, now), true)
})

test('hasAccess refuses missing, unpaid and cancelled plans', () => {
    assert.equal(hasAccess(null, now), false)
    assert.equal(hasAccess(undefined, now), false)
    for (const status of ['past_due', 'unpaid', 'canceled', 'incomplete', 'incomplete_expired', 'paused']) {
        assert.equal(hasAccess({ status, currentPeriodEnd: new Date(now + DAY) }, now), false, status)
    }
})

test('hasAccess refuses an active snapshot whose period ended long ago', () => {
    assert.equal(hasAccess({ status: 'active', currentPeriodEnd: new Date(now - DAY) }, now), false)
})

test('hasAccess keeps a short grace window after the period end', () => {
    assert.equal(hasAccess({ status: 'active', currentPeriodEnd: new Date(now - 5 * 60 * 1000) }, now), true)
})

test('a plan cancelled at period end keeps access until then', () => {
    const record = { status: 'active', cancelAtPeriodEnd: true, currentPeriodEnd: new Date(now + 3 * DAY) }
    assert.equal(hasAccess(record, now), true)
})

test('pickCurrentSubscription prefers a live plan over newer cancelled ones', () => {
    const picked = pickCurrentSubscription([
        { id: 'sub_old_cancelled', status: 'canceled', created: 300 },
        { id: 'sub_live', status: 'active', created: 100 },
        { id: 'sub_past_due', status: 'past_due', created: 200 }
    ])
    assert.equal(picked.id, 'sub_live')
})

test('pickCurrentSubscription falls back to a troubled, then the newest plan', () => {
    assert.equal(pickCurrentSubscription([
        { id: 'a', status: 'canceled', created: 300 },
        { id: 'b', status: 'past_due', created: 100 }
    ]).id, 'b')
    assert.equal(pickCurrentSubscription([
        { id: 'a', status: 'canceled', created: 100 },
        { id: 'b', status: 'incomplete_expired', created: 200 }
    ]).id, 'b')
    assert.equal(pickCurrentSubscription([]), null)
})

test('buildSubscriptionRecord flattens a Stripe subscription', () => {
    const record = buildSubscriptionRecord({
        id: 'sub_1',
        status: 'active',
        cancel_at_period_end: true,
        current_period_end: 1767225600,
        default_payment_method: { type: 'card', card: { brand: 'visa', last4: '4242', exp_month: 4, exp_year: 2030 } },
        items: {
            data: [{
                price: {
                    id: 'price_1',
                    product: 'prod_1',
                    unit_amount: 1549,
                    currency: 'usd',
                    recurring: { interval: 'month' }
                }
            }]
        }
    }, 'Standard', 'cs_1')

    assert.equal(record.subscriptionId, 'sub_1')
    assert.equal(record.planName, 'Standard')
    assert.equal(record.productId, 'prod_1')
    assert.equal(record.amount, 1549)
    assert.equal(record.interval, 'month')
    assert.equal(record.cancelAtPeriodEnd, true)
    assert.equal(record.checkoutSessionId, 'cs_1')
    assert.equal(record.currentPeriodEnd.toISOString(), '2026-01-01T00:00:00.000Z')
    assert.deepEqual(record.paymentMethod, { type: 'card', brand: 'visa', last4: '4242', expMonth: 4, expYear: 2030 })
})

test('buildSubscriptionRecord reads the period from the item on newer API versions', () => {
    const record = buildSubscriptionRecord({
        id: 'sub_2',
        status: 'active',
        items: { data: [{ current_period_end: 1767225600, price: { id: 'price_2' } }] }
    })
    assert.equal(record.currentPeriodEnd.toISOString(), '2026-01-01T00:00:00.000Z')
    assert.equal(record.paymentMethod, null)
})
