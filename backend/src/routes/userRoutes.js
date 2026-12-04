const express = require('express')
const {
  createUser,
  getAdminWorkspace,
  getAuditorWorkspace,
  getDashboard,
  getManagerWorkspace,
  getSharedWorkspace,
  listUsers,
  updateUserRole,
} = require('../controllers/userController')
const { ROLES } = require('../constants/roles')
const { protect } = require('../middleware/authMiddleware')
const { authorize } = require('../middleware/roleMiddleware')

const router = express.Router()

router.use(protect)

router.get('/dashboard', getDashboard)
router.get('/shared', authorize(ROLES.ADMIN, ROLES.MANAGER, ROLES.AUDITOR), getSharedWorkspace)
router.get('/admin', authorize(ROLES.ADMIN), getAdminWorkspace)
router.get('/manager', authorize(ROLES.ADMIN, ROLES.MANAGER), getManagerWorkspace)
router.get('/auditor', authorize(ROLES.ADMIN, ROLES.AUDITOR), getAuditorWorkspace)
router.get('/admin/users', authorize(ROLES.ADMIN), listUsers)
router.post('/admin/users', authorize(ROLES.ADMIN), createUser)
router.patch('/admin/users/:userId/role', authorize(ROLES.ADMIN), updateUserRole)

module.exports = router
