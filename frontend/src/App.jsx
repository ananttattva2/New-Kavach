import { Navigate, Route, Routes } from 'react-router-dom'
import FullScreenLoader from './components/FullScreenLoader'
import ProtectedRoute from './components/ProtectedRoute'
import PublicRoute from './components/PublicRoute'
import { ROLES } from './constants/roles'
import useAuth from './hooks/useAuth'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import PiboClientListPage from './pages/PiboClientListPage'
import PiboCompanyOnboardingPage from './pages/PiboCompanyOnboardingPage'
import PiboPlantAuthorizationPage from './pages/PiboPlantAuthorizationPage'
import PiboWorkspacePage from './pages/PiboWorkspacePage'
import UnauthorizedPage from './pages/UnauthorizedPage'
import { getDashboardRoute } from './utils/auth'

function HomeRoute() {
  const { isAuthenticated, user, isInitializing } = useAuth()

  if (isInitializing) {
    return <FullScreenLoader />
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  return <Navigate to={getDashboardRoute(user.role)} replace />
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route path="/admin/dashboard" element={<DashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.MANAGER]} />}>
        <Route path="/manager/dashboard" element={<DashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.AUDITOR]} />}>
        <Route path="/auditor/dashboard" element={<DashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.AUDITOR]} />}>
        <Route
          path="/plastic-waste/pibo"
          element={<PiboWorkspacePage />}
        />
        <Route
          path="/plastic-waste/pibo/clients"
          element={<PiboClientListPage />}
        />
        <Route
          path="/plastic-waste/pibo/company-basic-info"
          element={<PiboCompanyOnboardingPage />}
        />
        <Route
          path="/plastic-waste/pibo/plant-authorizations"
          element={<PiboPlantAuthorizationPage />}
        />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
