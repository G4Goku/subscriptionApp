const jwt = require('jsonwebtoken')
const authService = require('../service/auth.service')
const subscriptionService = require('../service/subscription.service')
const { hasAccess } = require('../utils/subscription')
const constants = require('../utils/constants')

const BEARER_PREFIX = 'Bearer '

/**
 * Clients send the token as `x-auth-token: Bearer <jwt>`. A bare token and a
 * standard `authorization` header are accepted too.
 */
const extractToken = (req) => {
    const header = req.header('x-auth-token') || req.header('authorization')
    if (!header) return null
    const token = header.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length) : header
    return token.trim() || null
}

const resolveUser = async (token) => {
    // verify, not decode: decoding alone accepts any forged payload
    const decoded = jwt.verify(token, process.env.JWT_TOKEN)
    return authService.getUserById({ _id: decoded.sub })
}

const auth = async (req, res, next) => {
    const token = extractToken(req)
    if (!token) return res.status(401).send({ message: constants.TOKEN_MISSING })
    try {
        const user = await resolveUser(token)
        if (!user) return res.status(401).send({ message: constants.INVALID_TOKEN })
        req.user = user
        next()
    } catch (error) {
        return res.status(401).send({ message: constants.INVALID_TOKEN })
    }
}

/**
 * Runs after `auth`. Lets a request through only when the user has a plan that
 * grants access.
 *
 * The stored snapshot answers the common case without calling Stripe. When it
 * says no, Stripe is asked once before refusing: that covers a renewal or a new
 * checkout whose webhook has not arrived yet, for example when webhooks are not
 * forwarded to a local server.
 */
const requireSubscription = async (req, res, next) => {
    if (hasAccess(req.user.subscription)) return next()
    try {
        const updated = await subscriptionService.syncUser(req.user)
        if (updated && hasAccess(updated.subscription)) {
            req.user = updated
            return next()
        }
    } catch (error) {
        console.error('subscription resync failed:', error.message)
    }
    return res.status(402).send({
        code: constants.SUBSCRIPTION_REQUIRED_CODE,
        message: constants.SUBSCRIPTION_REQUIRED
    })
}

const permission = async (req, res, next) => {
    await auth(req, res, () => {
        if (req.user.isAdmin !== true) return res.status(403).send({ message: constants.FORBIDDEN })
        next()
    })
}

module.exports = { auth, requireSubscription, permission }
