const express = require('express')
const middleware = require('../middleware/auth')
const router = express.Router()
const subscriptionController = require('../controller/subscription.controller')

router.get('/listPrices', middleware.auth, subscriptionController.listPrices)
router.post('/createSubscription', middleware.auth, subscriptionController.createSubscription)
router.post('/confirmSubscription', middleware.auth, subscriptionController.confirmSubscription)
router.get('/status', middleware.auth, subscriptionController.getSubscriptionStatus)
router.post('/portal', middleware.auth, subscriptionController.createPortalSession)
router.get('/invoices', middleware.auth, subscriptionController.listInvoices)

// The webhook route is mounted separately in app.js: it needs the raw request
// body for signature verification, before the JSON parser runs.
const webhookRouter = express.Router()
webhookRouter.post('/', express.raw({ type: 'application/json' }), subscriptionController.handleWebhook)

module.exports = router
module.exports.webhookRouter = webhookRouter
