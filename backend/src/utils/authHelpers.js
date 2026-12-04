const { ROLES } = require('../constants/roles')

const normalizeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  lastLoginAt: user.lastLoginAt,
  isActive: user.isActive,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
})

const serializeUser = (user) => ({
  user: normalizeUser(user),
  dashboardRoute: `/${user.role.toLowerCase()}/dashboard`,
})

const dashboardModules = {
  [ROLES.ADMIN]: [
    'User administration',
    'Client management',
    'Purchase upload',
    'Sales upload',
    'Credit tracking',
    'EPR compliance dashboard',
  ],
  [ROLES.MANAGER]: [
    'Client management',
    'Purchase upload',
    'Sales upload',
    'Credit tracking',
  ],
  [ROLES.AUDITOR]: [
    'EPR compliance dashboard',
    'Audit evidence review',
    'Read-only compliance reports',
  ],
}

module.exports = {
  dashboardModules,
  normalizeUser,
  serializeUser,
}
