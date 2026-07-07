import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/client'

const accountLeagues = [
  { label: 'NBA', logo: '/assets/leagues/nba-logo.jpg' },
  { label: 'MLB', logo: '/assets/leagues/mlb-logo.jpg' },
  { label: 'NHL', logo: '/assets/leagues/nhl-logo.jpg' },
  { label: 'NFL', logo: '/assets/leagues/nfl-logo.jpg' },
  { label: 'PGA', logo: '/assets/leagues/pga-logo.svg' },
]

function getInitials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean)

  if (!words.length) {
    return 'H'
  }

  return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}

function ProfilePage({ user, onLogout }) {
  const navigate = useNavigate()
  const [favorites, setFavorites] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [games, setGames] = useState([])

  useEffect(() => {
    async function loadProfileBoard() {
      try {
        const [favoritesRes, watchlistRes, gamesRes] = await Promise.all([
          api.get('/favorites'),
          api.get('/watchlist'),
          api.get('/games?limit=12'),
        ])

        setFavorites(favoritesRes.data.favorites || [])
        setWatchlist(watchlistRes.data.watchlist || [])
        setGames(gamesRes.data.games || [])
      } catch (error) {
        console.error('Could not load profile board:', error)
      }
    }

    loadProfileBoard()
  }, [])

  const gamesTonight = useMemo(() => {
    const today = new Date().toDateString()
    return games.filter((game) => new Date(game.startsAt).toDateString() === today)
  }, [games])

  function handleLogout() {
    onLogout()
    navigate('/')
  }

  return (
    <>
      <section className="profile-hero">
        <div className="container profile-hero-grid">
          <div>
            <span className="eyebrow">Profile Hub</span>
            <h1>Your Huddle account</h1>
            <p>
              Manage the account tied to your saved teams, watchlist games, and personalized game-day board.
            </p>
          </div>

          <div className="profile-card account-card">
            <div className="profile-avatar">{getInitials(user?.name)}</div>
            <div>
              <span className="profile-role">{user?.role || 'user'}</span>
              <h2>{user?.name || 'The Huddle Fan'}</h2>
              <p>{user?.email}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-band section-light">
        <div className="container profile-grid">
          <article className="profile-card profile-dashboard-card">
            <div className="profile-card-header">
              <span>Your Board</span>
              <strong>Game-day dashboard</strong>
            </div>
            <div className="profile-stat-grid">
              <div>
                <strong>{favorites.length}</strong>
                <span>Favorite Teams</span>
              </div>
              <div>
                <strong>{watchlist.length}</strong>
                <span>Watchlist Games</span>
              </div>
              <div>
                <strong>{gamesTonight.length}</strong>
                <span>Games Today</span>
              </div>
            </div>
            <div className="profile-preview-list">
              {(watchlist.length ? watchlist.slice(0, 3) : games.slice(0, 3)).map((item) => {
                const game = item.game || item
                return (
                  <Link key={item.id || game._id} to={`/games/${game._id}`}>
                    <span>{game.league}</span>
                    <strong>
                      {game.awayTeam?.abbreviation || 'TBD'} at {game.homeTeam?.abbreviation || 'TBD'}
                    </strong>
                    <small>{game.stage || game.status}</small>
                  </Link>
                )
              })}
            </div>
          </article>

          <article className="profile-card">
            <div className="profile-card-header">
              <span>Account Status</span>
              <strong>Signed in</strong>
            </div>
            <p>
              You are cleared into The Huddle. Your dashboard lives here now, with quick access to saved teams and games.
            </p>
            <div className="profile-actions">
              <button className="btn btn-outline-dark logout-action" type="button" onClick={handleLogout}>
                Log Out
              </button>
            </div>
          </article>

          <article className="profile-card league-preferences-card">
            <div className="profile-card-header">
              <span>Sports Board</span>
              <strong>Five league setup</strong>
            </div>
            <div className="profile-league-strip">
              {accountLeagues.map((league) => (
                <div key={league.label}>
                  <img src={league.logo} alt={`${league.label} logo`} />
                  <span>{league.label}</span>
                </div>
              ))}
            </div>
            <p>
              Use Games for the full slate and Teams for the league directory. This profile page is the clean home base for your saved board.
            </p>
          </article>
        </div>
      </section>
    </>
  )
}

export default ProfilePage
