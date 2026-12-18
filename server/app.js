require('dotenv').config()
const mongoose = require('mongoose')
const express = require('express')
const cors = require('cors')
const morgan = require('morgan')

const REQUIRED_ENV = ['JWT_TOKEN', 'MONGO_URL', 'STRIPE_SECRET_KEY']
const missing = REQUIRED_ENV.filter((name) => !process.env[name])
if (missing.length) {
    console.error(`FATAL ERROR: missing environment variables: ${missing.join(', ')}`)
    process.exit(1)
}
if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.warn('STRIPE_WEBHOOK_SECRET is not set: webhooks are refused, the app relies on checkout confirmation and resyncs')
}

const user = require('./routes/auth.route')
const subscription = require('./routes/subscription.route')
const movie = require('./routes/movie.route')
const myList = require('./routes/myList.route')

const API_PREFIX = '/api/v1/netflixClone'
const app = express()

mongoose.connect(process.env.MONGO_URL)
    .then(() => console.log('Mongo db connected'))
    .catch((err) => console.log('Mongo db connection failed', err.message))

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map((origin) => origin.trim())
app.use(cors({ origin: allowedOrigins }))
app.use(morgan('tiny'))

// must come before express.json(): Stripe signs the raw bytes
app.use(`${API_PREFIX}/subscription/webhook`, subscription.webhookRouter)

app.use(express.json({ limit: '100kb' }))
app.get(`${API_PREFIX}/health`, (req, res) => res.send({ ok: true }))
app.use(`${API_PREFIX}/user`, user)
app.use(`${API_PREFIX}/subscription`, subscription)
app.use(`${API_PREFIX}/movie`, movie)
app.use(`${API_PREFIX}/my-list`, myList)

app.use((req, res) => res.status(404).send({ message: 'Not found' }))
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
    console.error(error)
    res.status(error.status || 500).send({ message: error.expose ? error.message : 'Something went wrong' })
})

const port = process.env.PORT || 5000
app.listen(port, () => console.log(`App listening to port ${port}`))
