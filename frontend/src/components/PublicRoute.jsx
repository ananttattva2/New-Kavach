import { Navigate, Outlet } from 'react-router-dom'
import FullScreenLoader from './FullScreenLoader'
import useAuth from '../hooks/useAuth'
import { getDashboardRoute } from '../utils/auth'

function PublicRoute() {
  const { isAuthenticated, isInitializing, user } = useAuth()

  if (isInitializing) {
    return <FullScreenLoader />
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardRoute(user.role)} replace />
  }

  return <Outlet />
}

export default PublicRoute

