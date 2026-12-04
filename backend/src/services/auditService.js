const AuditLog = require('../models/AuditLog')

const createAuditLog = ({
  user = null,
  email = null,
  action,
  status,
  ipAddress = null,
  userAgent = null,
  metadata = {},
}) =>
  AuditLog.create({
    user,
    email,
    action,
    status,
    ipAddress,
    userAgent,
    metadata,
  })

module.exports = { createAuditLog }
