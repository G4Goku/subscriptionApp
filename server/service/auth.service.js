const User = require('../model/user.modal')
const jwt = require('jsonwebtoken')
const stripe = require('../config/stripe')

const TOKEN_TTL = process.env.JWT_EXPIRES_IN || '7d'

const register = async (data) => {
    const result = await User.create(data)
    return result
}

const getUserByEmail = async ({ email }) => {
    const result = await User.findOne({ email: String(email).toLowerCase().trim() })
    return result
}

const getUserById = async (id) => {
    const user = await User.findOne(id)
    return user
}

const createStripeCustomer = async ({ userName, email }) => {
    const customer = await stripe.customers.create({
        name: userName,
        email
    })
    return customer
}

const linkUserToCustomer = async (userId, customerId) => {
    // lets the dashboard and webhook logs point back at the app's user
    await stripe.customers.update(customerId, { metadata: { userId: String(userId) } })
}

const deleteStripeCustomer = async (customerId) => {
    await stripe.customers.del(customerId)
}

const generateToken = ({ sub }) => {
    return jwt.sign({ sub: String(sub) }, process.env.JWT_TOKEN, { expiresIn: TOKEN_TTL })
}

/**
 * The shape of a user the API is willing to send back: never the password hash
 * or internal ids.
 */
const toPublicUser = (user) => ({
    id: String(user._id),
    userName: user.userName,
    email: user.email,
    createdAt: user.createdAt
})

module.exports = {
    getUserByEmail,
    register,
    getUserById,
    createStripeCustomer,
    linkUserToCustomer,
    deleteStripeCustomer,
    generateToken,
    toPublicUser
}
