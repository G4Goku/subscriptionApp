const express = require('express')
const middleware = require('../middleware/auth')
const router = express.Router()
const movieController = require('../controller/movie.controller')

// the whole catalogue is for paying members only
router.use(middleware.auth, middleware.requireSubscription)

router.get('/list', movieController.listMovies)
router.get('/search', movieController.search)
router.get('/details/:mediaType/:id', movieController.getDetails)

module.exports = router
