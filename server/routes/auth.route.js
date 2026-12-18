const express = require('express')
const middleware = require('../middleware/auth')
const router = express.Router()
const authController = require('../controller/auth.controller')
const authValidation = require('../middleware/validation/user.validation')

router.post('/register', authValidation.register, authController.register)
router.post('/login', authValidation.login, authController.login)
router.get('/me', middleware.auth, authController.me)

module.exports = router
