const ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  AUDITOR: 'AUDITOR',
})

module.exports = {
  ROLES,
  ALL_ROLES: Object.values(ROLES),
}
