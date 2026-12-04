const express = require('express')
const {
  getCurrentUser,
  login,
  logout,
  refresh,
} = require('../controllers/authController')
const { protect } = require('../middleware/authMiddleware')

const router = express.Router()

router.post('/login', login)
router.post('/refresh', refresh)
router.post('/logout', logout)
router.get('/me', protect, getCurrentUser)

module.exports = router
