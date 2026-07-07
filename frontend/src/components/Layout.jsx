import { NavLink, Outlet } from 'react-router-dom'
import AIAssistantWidget from './AIAssistantWidget'

function Layout({ user }) {
  return (
    <div className="app-shell">
      <nav className="navbar navbar-expand-lg huddle-nav">
        <div className="container">
          <NavLink className="navbar-brand brand-lockup" to="/">
            <span className="brand-mark">H</span>
            <span>The Huddle</span>
          </NavLink>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav">
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="mainNav">
            <div className="navbar-nav ms-auto">
              <NavLink className="nav-link" to="/">Home</NavLink>
              <NavLink className="nav-link" to="/games">Games</NavLink>
              <NavLink className="nav-link" to="/teams">Teams</NavLink>
              {user?.role === 'user' && <NavLink className="nav-link" to="/dashboard">Dashboard</NavLink>}
              {user?.role === 'admin' && <NavLink className="nav-link" to="/admin">Admin</NavLink>}
              {!user && <NavLink className="nav-link" to="/signup">Sign Up</NavLink>}
              {!user && <NavLink className="nav-link login-link" to="/login">Login</NavLink>}
              {user && (
                <NavLink className="nav-user-pill" to="/profile">
                  <span>{user.role}</span>
                  Profile
                </NavLink>
              )}
            </div>
          </div>
        </div>
      </nav>

      <Outlet />

      <AIAssistantWidget user={user} />

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <strong>The Huddle</strong>
            <p>Your five-league sports hub — matchups, watchlists, and real-time slate reads.</p>
            <p className="footer-credit">SE/COM S 3190 — Team AH-6</p>
          </div>
          <div className="footer-meta">
            <span>NBA</span>
            <span>MLB</span>
            <span>NHL</span>
            <span>NFL</span>
            <span>PGA</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Layout
