import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <div className="page-shell centered-page">
      <section className="panel compact-panel">
        <p className="eyebrow">404</p>
        <h1>Page Not Found</h1>
        <p className="hero-copy">The page you requested does not exist in EPR Kavach.</p>
        <Link to="/" className="primary-button inline-button">
          Go home
        </Link>
      </section>
    </div>
  )
}

export default NotFoundPage
