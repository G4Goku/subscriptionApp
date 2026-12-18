const Joi = require('joi')
const constants = require('../../utils/constants')

const email = Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required()

const schemas = {
    register: Joi.object({
        userName: Joi.string().trim().min(2).max(30).required(),
        email,
        password: Joi.string().min(6).max(72).required()
    }),
    // no length rule on login, so accounts made under older rules still sign in
    login: Joi.object({
        email,
        password: Joi.string().required()
    }),
    myListItem: Joi.object({
        tmdbId: Joi.number().integer().positive().required(),
        mediaType: Joi.string().valid('movie', 'tv').required(),
        title: Joi.string().allow('', null).max(300),
        posterPath: Joi.string().allow('', null).max(300),
        backdropPath: Joi.string().allow('', null).max(300)
    })
}

/**
 * Validates the body and replaces it with the normalised value (trimmed,
 * lowercased email and so on), dropping unknown keys.
 */
const validate = (schema) => (req, res, next) => {
    const { error, value } = schema.validate(req.body, { stripUnknown: true })
    if (error) return res.status(400).json({ error: error.details[0].message, message: error.details[0].message || constants.BAD_REQUEST })
    req.body = value
    next()
}

module.exports = {
    register: validate(schemas.register),
    login: validate(schemas.login),
    myListItem: validate(schemas.myListItem)
}
