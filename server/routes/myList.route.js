const express = require('express')
const middleware = require('../middleware/auth')
const validation = require('../middleware/validation/user.validation')
const router = express.Router()
const myListController = require('../controller/myList.controller')

router.use(middleware.auth, middleware.requireSubscription)

router.get('/', myListController.getMyList)
router.post('/', validation.myListItem, myListController.addToMyList)
router.delete('/:mediaType/:id', myListController.removeFromMyList)

module.exports = router
