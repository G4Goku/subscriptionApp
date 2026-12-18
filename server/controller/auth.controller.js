const authService = require('../service/auth.service')
const subscriptionService = require('../service/subscription.service')
const constants = require('../utils/constants')
const bcrypt = require('bcrypt')

const register = async (req, res) => {
    let stripeCustomer = null
    try {
        const { userName, email, password } = req.body
        const existing = await authService.getUserByEmail({ email })
        if (existing) return res.status(400).send({ message: constants.EMAIL_ALREADY_EXIST })

        // every account gets a Stripe customer up front, so checkout, the billing
        // portal and webhooks all key off the same id
        stripeCustomer = await authService.createStripeCustomer({ email, userName })
        const hashedPassword = await bcrypt.hash(password, 10)
        const user = await authService.register({
            userName,
            email,
            password: hashedPassword,
            stripeCustomerId: stripeCustomer.id
        })
        await authService.linkUserToCustomer(user._id, stripeCustomer.id).catch(() => null)

        const token = authService.generateToken({ sub: user._id })
        return res.status(201).send({
            token,
            user: authService.toPublicUser(user),
            message: constants.REGISTRATION_SUCCESS
        })
    } catch (error) {
        // do not leave an orphaned customer in Stripe when the user was not saved
        if (stripeCustomer) await authService.deleteStripeCustomer(stripeCustomer.id).catch(() => null)
        console.error('register failed:', error.message)
        return res.status(500).send({ message: constants.REGISTRATION_FAILED })
    }
}

const login = async (req, res) => {
    try {
        const { email, password } = req.body
        const user = await authService.getUserByEmail({ email })
        // one message for both cases, so the form cannot be used to find accounts
        if (!user) return res.status(400).send({ message: constants.INVALID_CREDENTIALS })
        const validPassword = await bcrypt.compare(password, user.password)
        if (!validPassword) return res.status(400).send({ message: constants.INVALID_CREDENTIALS })

        const token = authService.generateToken({ sub: user._id })
        return res.status(200).send({
            token,
            user: authService.toPublicUser(user),
            message: constants.LOGIN_SUCCESS
        })
    } catch (error) {
        console.error('login failed:', error.message)
        return res.status(500).send({ message: error.message })
    }
}

/**
 * Who is signed in and whether they can watch. Reads the stored snapshot, so it
 * is cheap enough to call on every page load.
 */
const me = async (req, res) => {
    const user = req.user
    return res.status(200).send({
        user: authService.toPublicUser(user),
        ...subscriptionService.describeAccess(user.subscription)
    })
}

module.exports = {
    register,
    login,
    me
}
