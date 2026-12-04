import { Navigate, Outlet, useLocation } from 'react-router-dom'
import FullScreenLoader from './FullScreenLoader'
import useAuth from '../hooks/useAuth'

function ProtectedRoute({ allowedRoles = [] }) {
  const { isAuthenticated, isInitializing, user } = useAuth()
  const location = useLocation()

  if (isInitializing) {
    return <FullScreenLoader />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/unauthorized" replace />
  }

  return <Outlet />
}

export default ProtectedRoute

