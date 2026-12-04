import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

function LoginPage() {
  const location = useLocation()
  const { login } = useAuth()
  const [formState, setFormState] = useState({
    email: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const locationMessage = useMemo(() => {
    if (location.state?.from) {
      return 'Please sign in to continue to your protected workspace.'
    }

    return 'Authenticate with your role-based access to continue.'
  }, [location.state])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormState((currentState) => ({
      ...currentState,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await login(formState)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed. Please verify your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="page-shell auth-page">
      <section className="hero-panel">
        <p className="eyebrow">Compliance SaaS Authentication</p>
        <h1>EPR Kavach</h1>
        <p className="hero-copy">
          Securely access role-specific dashboards for administrators, operations managers,
          and auditors.
        </p>
        <div className="role-grid">
          <article className="role-card">
            <h2>Admin</h2>
            <p>Controls users, roles, governance settings, and future platform modules.</p>
          </article>
          <article className="role-card">
            <h2>Manager</h2>
            <p>Manages client operations, uploads, and credit-tracking workflows.</p>
          </article>
          <article className="role-card">
            <h2>Auditor</h2>
            <p>Reviews audit trails, evidence, and compliance readiness outputs.</p>
          </article>
        </div>
      </section>

      <section className="panel login-panel">
        <div>
          <p className="eyebrow">Sign In</p>
          <h2>Access your workspace</h2>
          <p className="muted-text">{locationMessage}</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            <span>Email</span>
            <input
              type="email"
              name="email"
              value={formState.email}
              onChange={handleChange}
              placeholder="you@eprkavach.com"
              autoComplete="email"
              required
            />
          </label>

          <label>
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={formState.password}
              onChange={handleChange}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </label>

          {error ? <p className="form-error">{error}</p> : null}

          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in securely'}
          </button>
        </form>

        <div className="support-note">
          <p>Seed initial users from the backend with <code>npm run seed</code>.</p>
          <p>Passwords and secrets stay environment-driven for deployment safety.</p>
        </div>
      </section>
    </div>
  )
}

export default LoginPage

