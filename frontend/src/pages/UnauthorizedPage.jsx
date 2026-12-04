import { Link } from 'react-router-dom'

function UnauthorizedPage() {
  return (
    <div className="page-shell centered-page">
      <section className="panel compact-panel">
        <p className="eyebrow">Access Denied</p>
        <h1>Unauthorized</h1>
        <p className="hero-copy">
          Your account is authenticated, but the requested route is not available for your role.
        </p>
        <Link to="/" className="primary-button inline-button">
          Return to dashboard
        </Link>
      </section>
    </div>
  )
}

export default UnauthorizedPage
