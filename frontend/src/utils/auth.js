import { ROLES } from '../constants/roles'

export const getDashboardRoute = (role) => {
  switch (role) {
    case ROLES.ADMIN:
      return '/admin/dashboard'
    case ROLES.MANAGER:
      return '/manager/dashboard'
    case ROLES.AUDITOR:
      return '/auditor/dashboard'
    default:
      return '/login'
  }
}

export const formatDateTime = (value) => {
  if (!value) {
    return 'Not available'
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export const isExpired = (expiresAt) => {
  if (!expiresAt) {
    return true
  }

  return new Date(expiresAt).getTime() <= Date.now()
}
