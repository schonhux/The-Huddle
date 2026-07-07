import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import PlaceholderPage from './pages/PlaceholderPage'
import AuthPage from './pages/AuthPage'
import ProfilePage from './pages/ProfilePage'
import Watchlist from './pages/Watchlist'
import Favorites from './pages/Favorites'
import GamesPage from './pages/GamesPage'
import GameDetailsPage from './pages/GameDetailsPage'
import TeamsPage from './pages/TeamsPage'
import DashboardPage from './pages/DashboardPage'
import ProtectedRoute from './components/ProtectedRoute'
import { clearSession, getStoredSession, storeSession } from './auth/session'

function App() {
  const [{ user }, setSession] = useState(getStoredSession)

  function handleSession(nextSession) {
    storeSession(nextSession)
    setSession(nextSession)
  }

  function handleLogout() {
    clearSession()
    setSession({ token: null, user: null })
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout user={user} />}>
          <Route path="/" element={<Home />} />
          <Route path="/games" element={<GamesPage user={user} />} />
          <Route path="/games/:id" element={<GameDetailsPage />} />
          <Route path="/leagues/:league" element={<Navigate to="/games" replace />} />
          <Route path="/teams" element={<TeamsPage user={user} />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute user={user} role="user">
                <DashboardPage eyebrow="Dashboard" title="Your personal game board" user={user}>Saved teams, watchlist games, and related matchups will roll up here.</DashboardPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/favorites"
            element={
              <ProtectedRoute user={user}>
                <Favorites eyebrow="Favorites" title="Teams you actually follow" user={user}>Favorites will support adding, editing notes, prioritizing, and removing teams.</Favorites>
              </ProtectedRoute>
            }
          />
          <Route
            path="/watchlist"
            element={
              <ProtectedRoute user={user}>
                <Watchlist eyebrow="Watchlist" title="Plan what to watch next" user={user}>The watchlist will track games, notes, reminders, priority, and viewing status.</Watchlist>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute user={user} role="admin">
                <DashboardPage eyebrow="Admin" title="Control room for the sports data" user={user}>Manage games, teams, users, and the current sports board.</DashboardPage>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute user={user}>
                <ProfilePage user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/login"
            element={<AuthPage mode="login" user={user} onSession={handleSession} />}
          />
          <Route
            path="/signup"
            element={<AuthPage mode="signup" user={user} onSession={handleSession} />}
          />
          <Route
            path="*"
            element={<PlaceholderPage eyebrow="404" title="That page is out of bounds">Use the navigation to get back to the main slate.</PlaceholderPage>}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
