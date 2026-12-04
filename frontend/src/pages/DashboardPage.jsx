import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import apiClient from '../api/client'
import { ROLE_LABELS, ROLES } from '../constants/roles'
import useAuth from '../hooks/useAuth'
import { formatDateTime } from '../utils/auth'

function DashboardPage() {
  const navigate = useNavigate()
  const { user, logout, accessTokenExpiresAt } = useAuth()
  const [error, setError] = useState('')
  const [adminUsers, setAdminUsers] = useState([])
  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    password: '',
    role: ROLES.MANAGER,
  })
  const [adminStatus, setAdminStatus] = useState({
    type: '',
    message: '',
  })
  const [currentView, setCurrentView] = useState('dashboard')

  useEffect(() => {
    const loadWorkspace = async () => {
      setError('')

      try {
        if (user?.role === ROLES.ADMIN) {
          const { data } = await apiClient.get('/users/admin/users')
          if (data?.users) {
            setAdminUsers(data.users)
          }
        }
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Unable to load dashboard data.')
      }
    }

    if (user?.role) {
      loadWorkspace()
    }
  }, [user?.role])

  const greeting = useMemo(() => {
    if (!user) {
      return 'Welcome'
    }

    return `Welcome back, ${user.name}`
  }, [user])

  const sidebarSections = useMemo(
    () => [
      {
        title: 'Navigation',
        items: [
          { label: 'Dashboard', view: 'dashboard' },
          { label: 'Kavach Audit' },
          { label: 'Plastic Waste', view: 'plastic-waste-selection' },
          { label: 'E-Waste' },
          { label: 'Battery Waste' },
          { label: 'ELV' },
          { label: 'Used Oil' },
          { label: 'Client Connect' },
          { label: 'Administration' },
        ],
      },
    ],
    [],
  )

  const primaryModules = useMemo(
    () => [
      {
        title: 'Plastic Waste',
        badge: 'Active',
        description: 'Manage PIBO and PWP registrations under Plastic Waste Management Rules.',
        accent: 'green',
        cta: 'Access Workspace',
        view: 'plastic-waste-selection',
      },
      {
        title: 'E-Waste',
        badge: 'Active',
        description: 'Track electronic waste compliance, registrations, and plant readiness.',
        accent: 'blue',
        cta: 'Launching Soon',
      },
      {
        title: 'Battery Waste',
        badge: 'Upcoming',
        description: 'Battery waste workflows can be added once this module is enabled.',
        accent: 'amber',
        cta: 'Launching Soon',
      },
      {
        title: 'End Of Life (ELV)',
        badge: 'Upcoming',
        description: 'Prepare ELV processes for future compliance rollout.',
        accent: 'red',
        cta: 'Launching Soon',
      },
      {
        title: 'Used Oil',
        badge: 'Upcoming',
        description: 'Used oil registration and approval flows can be connected later.',
        accent: 'slate',
        cta: 'Launching Soon',
      },
    ],
    [],
  )

  const plasticWasteWorkspaces = useMemo(
    () => [
      {
        title: 'PIBO',
        tag: 'Type I, II, III',
        accent: 'orange',
        description: 'Producer, Importer & Brand Owner onboarding and compliance setup.',
        points: ['Producers', 'Importers', 'Brand Owners', 'Extended Producer Responsibility'],
        actionLabel: 'Continue Registration',
        to: '/plastic-waste/pibo',
      },
      {
        title: 'PWP',
        tag: 'Processors',
        accent: 'green',
        description: 'Plastic Waste Processor workspace for recyclers and co-processors.',
        points: ['Recyclers', 'Waste Processors', 'Co-processors', 'Waste Management Agencies'],
        actionLabel: 'Coming Soon',
        disabled: true,
      },
      {
        title: 'Paper',
        tag: 'Paper Waste',
        accent: 'blue',
        description: 'Paper waste management workspace for recyclers, manufacturers, and pulp mills.',
        points: ['Recyclers', 'Manufacturers', 'Waste Collectors', 'Pulp Mills'],
        actionLabel: 'Coming Soon',
        disabled: true,
      },
      {
        title: 'Metal',
        tag: 'Metal Waste',
        accent: 'slate',
        description: 'Metal waste management setup for scrap dealers, foundries, and recyclers.',
        points: ['Scrap Dealers', 'Foundries', 'Recyclers', 'Smelters'],
        actionLabel: 'Coming Soon',
        disabled: true,
      },
      {
        title: 'Glass',
        tag: 'Glass Waste',
        accent: 'teal',
        description: 'Glass waste management workflows for cullet suppliers and manufacturers.',
        points: ['Cullet Suppliers', 'Glass Manufacturers', 'Recyclers', 'Bottling Plants'],
        actionLabel: 'Coming Soon',
        disabled: true,
      },
      {
        title: 'Sanitary Waste',
        tag: 'Sanitary Waste',
        accent: 'red',
        description: 'Sanitary waste operations for incinerators, collection agencies, and facilities.',
        points: ['Incinerators', 'Collection Agencies', 'Disposal Facilities', 'Treatment Plants'],
        actionLabel: 'Coming Soon',
        disabled: true,
      },
    ],
    [],
  )

  const viewMeta = useMemo(
    () => ({
      dashboard: {
        eyebrow: `${ROLE_LABELS[user.role]} Dashboard`,
        title: greeting,
        description:
          'Use the dashboard for day-to-day compliance activity, team access, and quick actions.',
      },
      'module-selection': {
        eyebrow: 'Add Client',
        title: 'Choose Compliance Module',
        description:
          'Select the waste module first. This decides which registration cards and workflows are shown next.',
      },
      'plastic-waste-selection': {
        eyebrow: 'Plastic Waste',
        title: 'Choose Plastic Waste Registration Type',
        description:
          'Select the registration card to continue. PIBO opens the dedicated workspace with Add Client and Client List.',
      },
    }),
    [greeting, user.role],
  )

  if (!user) {
    return null
  }

  const handleAdminChange = (event) => {
    const { name, value } = event.target
    setAdminForm((currentState) => ({
      ...currentState,
      [name]: value,
    }))
  }

  const handleCreateUser = async (event) => {
    event.preventDefault()
    setAdminStatus({ type: '', message: '' })

    try {
      const { data } = await apiClient.post('/users/admin/users', adminForm)
      setAdminUsers((current) => [data.user, ...current])
      setAdminForm({
        name: '',
        email: '',
        password: '',
        role: ROLES.MANAGER,
      })
      setAdminStatus({ type: 'success', message: 'User created successfully.' })
    } catch (requestError) {
      setAdminStatus({
        type: 'error',
        message:
          requestError.response?.data?.message || 'Unable to create the user. Please try again.',
      })
    }
  }

  const handleRoleUpdate = async (userId, role) => {
    setAdminStatus({ type: '', message: '' })

    try {
      const { data } = await apiClient.patch(`/users/admin/users/${userId}/role`, { role })
      setAdminUsers((current) =>
        current.map((item) => (item.id === userId ? data.user : item)),
      )
      setAdminStatus({ type: 'success', message: 'Role updated successfully.' })
    } catch (requestError) {
      setAdminStatus({
        type: 'error',
        message:
          requestError.response?.data?.message || 'Unable to update the role. Please try again.',
      })
    }
  }

  const handleSidebarNavigation = (view) => {
    if (!view) {
      return
    }

    setCurrentView(view)
  }

  const handleAddClient = () => {
    setCurrentView('module-selection')
  }

  const handleModuleCardClick = (module) => {
    if (module.view) {
      setCurrentView(module.view)
    }
  }

  const handleWorkspaceCardClick = (workspace) => {
    if (workspace.to) {
      navigate(workspace.to)
    }
  }

  const showSelectionView = currentView === 'module-selection' || currentView === 'plastic-waste-selection'
  const currentHeader = viewMeta[currentView]

  return (
    <div className="page-shell dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <p className="eyebrow">Navigation</p>
          <h2>EPR Kavach</h2>
          <p className="muted-text">Compliance workspace</p>
        </div>

        {sidebarSections.map((section) => (
          <div key={section.title} className="sidebar-section">
            <p className="sidebar-title">{section.title}</p>
            <div className="sidebar-links">
              {section.items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`sidebar-link${item.view === currentView ? ' is-active' : ''}`}
                  onClick={() => handleSidebarNavigation(item.view)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="sidebar-footer panel">
          <p className="eyebrow">Logged In As</p>
          <strong>{ROLE_LABELS[user.role]}</strong>
          <p className="muted-text">{user.email}</p>
        </div>
      </aside>

      <main className="dashboard-main">
        <section className="dashboard-header panel">
          <div>
            <p className="eyebrow">{currentHeader.eyebrow}</p>
            <h1>{currentHeader.title}</h1>
            <p className="hero-copy">{currentHeader.description}</p>
            <div className="dashboard-cta-row">
              <button type="button" className="primary-button inline-button" onClick={handleAddClient}>
                Add Client
              </button>
              {showSelectionView ? (
                <button
                  type="button"
                  className="secondary-button inline-button"
                  onClick={() =>
                    setCurrentView(
                      currentView === 'plastic-waste-selection' ? 'module-selection' : 'dashboard',
                    )
                  }
                >
                  Back
                </button>
              ) : null}
            </div>
          </div>

          <div className="header-actions">
            <div className="token-card">
              <span>Session expires</span>
              <strong>{formatDateTime(accessTokenExpiresAt)}</strong>
            </div>
            <button type="button" className="secondary-button" onClick={logout}>
              Logout
            </button>
          </div>
        </section>

        <section className="panel profile-panel">
          <div>
            <p className="eyebrow">Authenticated User</p>
            <h2>{user.email}</h2>
          </div>
          <div className="info-grid">
            <div>
              <span>Role</span>
              <strong>{ROLE_LABELS[user.role]}</strong>
            </div>
            <div>
              <span>Last Login</span>
              <strong>{formatDateTime(user.lastLoginAt)}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{user.isActive ? 'Active' : 'Inactive'}</strong>
            </div>
          </div>
        </section>

        {error ? <p className="form-error panel">{error}</p> : null}

        {currentView === 'module-selection' ? (
          <>
            <section className="panel selection-guide">
              <p className="eyebrow">Step 1</p>
              <h2>Select Waste Module</h2>
              <p className="muted-text">
                Choose `Plastic Waste` to open the next card screen with `PIBO`, `PWP`, and other registration types.
              </p>
            </section>
            <section className="module-grid">
              {primaryModules.map((module) => (
                <button
                  key={module.title}
                  type="button"
                  className={`panel module-card module-card-${module.accent} interactive-card`}
                  onClick={() => handleModuleCardClick(module)}
                  disabled={!module.view}
                >
                  <div className="module-card-header">
                    <div className="module-icon">{module.title.slice(0, 1)}</div>
                    <span className={`module-badge module-badge-${module.badge.toLowerCase()}`}>
                      {module.badge}
                    </span>
                  </div>
                  <h2>{module.title}</h2>
                  <p className="muted-text">{module.description}</p>
                  <span className="card-link-text">{module.cta}</span>
                </button>
              ))}
            </section>
          </>
        ) : null}

        {currentView === 'plastic-waste-selection' ? (
          <>
            <section className="panel selection-guide">
              <p className="eyebrow">Step 2</p>
              <h2>Choose Registration Card</h2>
              <p className="muted-text">
                Click `PIBO` to open `Company Basic Info`. Other cards stay available for future modules.
              </p>
            </section>
            <section className="workspace-grid workspace-grid-expanded">
              {plasticWasteWorkspaces.map((workspace) => (
                <button
                  key={workspace.title}
                  type="button"
                  className={`panel workspace-card workspace-card-${workspace.accent} interactive-card`}
                  onClick={() => handleWorkspaceCardClick(workspace)}
                  disabled={workspace.disabled}
                >
                  <div className="workspace-card-header">
                    <div className="module-icon">{workspace.title.slice(0, 1)}</div>
                    <span className="workspace-tag">{workspace.tag}</span>
                  </div>
                  <h2>{workspace.title}</h2>
                  <p className="muted-text">{workspace.description}</p>
                  <ul className="feature-list workspace-points">
                    {workspace.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <div className="workspace-actions">
                    <span className="card-link-text">{workspace.actionLabel}</span>
                  </div>
                </button>
              ))}
            </section>
          </>
        ) : null}

        {currentView === 'dashboard' ? (
          <section className="dashboard-grid">
            {user.role === ROLES.ADMIN ? (
              <article className="panel wide-panel">
                <p className="eyebrow">User Administration</p>
                <h2>Create users and assign roles</h2>
                <p className="muted-text">
                  Admins can provision new accounts and adjust roles for compliance teams.
                </p>

                <form className="login-form admin-form-grid" onSubmit={handleCreateUser}>
                  <label>
                    <span>Full name</span>
                    <input
                      type="text"
                      name="name"
                      value={adminForm.name}
                      onChange={handleAdminChange}
                      placeholder="Full name"
                      required
                    />
                  </label>

                  <label>
                    <span>Email</span>
                    <input
                      type="email"
                      name="email"
                      value={adminForm.email}
                      onChange={handleAdminChange}
                      placeholder="user@eprkavach.com"
                      required
                    />
                  </label>

                  <label>
                    <span>Password</span>
                    <input
                      type="password"
                      name="password"
                      value={adminForm.password}
                      onChange={handleAdminChange}
                      placeholder="Set a temporary password"
                      minLength={8}
                      required
                    />
                  </label>

                  <label>
                    <span>Role</span>
                    <select name="role" value={adminForm.role} onChange={handleAdminChange}>
                      <option value={ROLES.ADMIN}>Admin</option>
                      <option value={ROLES.MANAGER}>Manager</option>
                      <option value={ROLES.AUDITOR}>Auditor</option>
                    </select>
                  </label>

                  <button type="submit" className="primary-button">
                    Create user
                  </button>
                </form>

                {adminStatus.message ? (
                  <p className={adminStatus.type === 'error' ? 'form-error' : 'muted-text'}>
                    {adminStatus.message}
                  </p>
                ) : null}

                <div className="admin-user-list">
                  <h3>Existing users</h3>
                  {adminUsers.length === 0 ? (
                    <p className="muted-text">No users found yet.</p>
                  ) : (
                    <ul className="feature-list admin-users-reset">
                      {adminUsers.map((adminUser) => (
                        <li key={adminUser.id} className="admin-user-row">
                          <div>
                            <strong>{adminUser.name}</strong>
                            <p className="muted-text">{adminUser.email}</p>
                          </div>
                          <div className="admin-role-control">
                            <label>
                              <span>Role</span>
                              <select
                                value={adminUser.role}
                                onChange={(event) => handleRoleUpdate(adminUser.id, event.target.value)}
                              >
                                <option value={ROLES.ADMIN}>Admin</option>
                                <option value={ROLES.MANAGER}>Manager</option>
                                <option value={ROLES.AUDITOR}>Auditor</option>
                              </select>
                            </label>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ) : null}
          </section>
        ) : null}
      </main>
    </div>
  )
}

export default DashboardPage
