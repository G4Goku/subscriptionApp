/**
 * Creates the three plans and a billing portal configuration in the Stripe
 * account behind STRIPE_SECRET_KEY. Safe to run again: plans are found by
 * lookup key and only created when missing.
 *
 *   npm run seed:stripe
 */
require('dotenv').config()
const stripe = require('../config/stripe')
const { PLAN_LOOKUP_KEYS } = require('../service/subscription.service')

const CURRENCY = (process.env.SEED_CURRENCY || 'usd').toLowerCase()

const PLANS = [
    {
        lookupKey: PLAN_LOOKUP_KEYS[0],
        name: 'Basic',
        amount: 799,
        metadata: { video_quality: 'Good', resolution: '720p', devices: '1', downloads: '1' }
    },
    {
        lookupKey: PLAN_LOOKUP_KEYS[1],
        name: 'Standard',
        amount: 1549,
        metadata: { video_quality: 'Great', resolution: '1080p', devices: '2', downloads: '2' }
    },
    {
        lookupKey: PLAN_LOOKUP_KEYS[2],
        name: 'Premium',
        amount: 2299,
        metadata: { video_quality: 'Best', resolution: '4K + HDR', devices: '4', downloads: '6' }
    }
]

const ensurePlan = async (plan) => {
    const existing = await stripe.prices.list({ lookup_keys: [plan.lookupKey], active: true, expand: ['data.product'] })
    if (existing.data.length) {
        console.log(`  ${plan.name}: exists (${existing.data[0].id})`)
        return existing.data[0]
    }
    const product = await stripe.products.create({
        name: plan.name,
        description: `${plan.metadata.resolution} on up to ${plan.metadata.devices} device(s) at a time`,
        metadata: { ...plan.metadata, app: 'netflix-clone' }
    })
    const price = await stripe.prices.create({
        product: product.id,
        unit_amount: plan.amount,
        currency: CURRENCY,
        recurring: { interval: 'month' },
        lookup_key: plan.lookupKey,
        nickname: plan.name
    })
    console.log(`  ${plan.name}: created ${price.id}`)
    return { ...price, product }
}

const createPortalConfiguration = async (prices) => {
    const configuration = await stripe.billingPortal.configurations.create({
        business_profile: { headline: 'Manage your membership' },
        features: {
            customer_update: { enabled: true, allowed_updates: ['email', 'address'] },
            invoice_history: { enabled: true },
            payment_method_update: { enabled: true },
            subscription_cancel: {
                enabled: true,
                mode: 'at_period_end',
                cancellation_reason: {
                    enabled: true,
                    options: ['too_expensive', 'unused', 'missing_features', 'other']
                }
            },
            subscription_update: {
                enabled: true,
                default_allowed_updates: ['price'],
                proration_behavior: 'create_prorations',
                products: prices.map((price) => ({
                    product: typeof price.product === 'string' ? price.product : price.product.id,
                    prices: [price.id]
                }))
            }
        }
    })
    return configuration
}

const main = async () => {
    if (!process.env.STRIPE_SECRET_KEY) throw new Error('Set STRIPE_SECRET_KEY in server/.env first')
    if (!process.env.STRIPE_SECRET_KEY.startsWith('sk_test_')) {
        throw new Error('Refusing to seed: STRIPE_SECRET_KEY is not a test mode key')
    }

    console.log('Plans:')
    const prices = []
    for (const plan of PLANS) prices.push(await ensurePlan(plan))

    console.log('Billing portal:')
    const configuration = await createPortalConfiguration(prices)
    console.log(`  created ${configuration.id}`)
    console.log('\nAdd this line to server/.env so plan changes in the portal offer these plans:')
    console.log(`STRIPE_PORTAL_CONFIGURATION_ID=${configuration.id}`)
}

main().catch((error) => {
    console.error(error.message)
    process.exit(1)
})
