import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import MatchupMedia from '../components/MatchupMedia'
import api from '../api/client'

function formatDetailTime(value) {
  if (!value) {
    return 'Time TBD'
  }

  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function statusLabel(status) {
  if (status === 'scheduled') {
    return 'UPCOMING'
  }

  return status?.toUpperCase() || 'UPCOMING'
}

function teamName(team) {
  if (!team) {
    return 'Team TBD'
  }

  if (team.name?.toLowerCase().startsWith(team.city?.toLowerCase())) {
    return team.name
  }

  return `${team.city} ${team.shortName || team.name}`
}

function teamShort(team) {
  return team?.abbreviation || 'TBD'
}

function cleanStoryText(text) {
  const value = String(text || '')

  if (/demo|seed|placeholder|dashboard context/i.test(value)) {
    return ''
  }

  return value
}

function matchupRead(game) {
  const away = teamName(game.awayTeam)
  const home = teamName(game.homeTeam)
  const stage = game.stage || 'Slate matchup'
  const base = cleanStoryText(game.storyline) || cleanStoryText(game.summary)

  if (game.league === 'NBA' && stage.includes('OKC wins series')) {
    return `${stage}. Oklahoma City swept the series with dominant two-way play, home-court control, and a closing mentality that eliminated any doubt. The Thunder move on as the clear Western Conference threat.`
  }

  if (game.league === 'NBA' && stage.includes('Series tied')) {
    return `${stage}. This is the swing-game window — both teams have traded answers and now the pressure shifts to whoever blinks first. Watch the guard matchups, late-clock execution, and home-court energy.`
  }

  if (game.league === 'MLB' && (game.tags || []).includes('rivalry')) {
    return `${away} and ${home} carry real rivalry energy into a regular-season window. The read is ballpark feel, bullpen pressure, and whether the lineup that starts fast can keep control late.`
  }

  if (game.league === 'NHL' && stage.toLowerCase().includes('series tied')) {
    return `${stage}. This is the swing-game setup: tied series, tighter shifts, and every special-teams chance feeling heavier.`
  }

  if (game.league === 'NFL') {
    return `The NFL board is in offseason mode, so this lane is about divisions, schedule drops, roster movement, and which teams users want saved before the season turns live.`
  }

  return base || `${away} at ${home} gives the slate another clean matchup with time, venue, broadcast, and watchlist context ready.`
}

function TeamPanel({ side, team }) {
  const primaryColor = team?.primaryColor || '#0b55ff'
  const secondaryColor = team?.secondaryColor || '#e40446'
  const teamMeta = [team?.conference || team?.league, team?.division].filter(Boolean).join(' - ')

  return (
    <div className="detail-team-panel">
      <span
        className="team-color-bar"
        style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }}
      />
      <div className="detail-team-logo">
        {team?.logoUrl ? <img src={team.logoUrl} alt="" /> : <span>{teamShort(team)}</span>}
      </div>
      <div>
        <p>{side}</p>
        <h2>{teamShort(team)}</h2>
        <strong>{teamName(team)}</strong>
        <span>{teamMeta || 'Team info ready'}</span>
      </div>
    </div>
  )
}

function GameDetailsPage() {
  const { id } = useParams()
  const [game, setGame] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [watchlistModalOpen, setWatchlistModalOpen] = useState(false)
  const [selectedGame, setSelectedGame] = useState(null)
  const [watchlistForm, setWatchlistForm] = useState({
    notes: '',
    status: 'planned',
  })

  useEffect(() => {
    let ignore = false

    async function loadGame() {
      setLoading(true)
      setError('')

      try {
        const { data } = await api.get(`/games/${id}`)
        const nextGame = data.game
        const eventResponse = await api.get(`/events?league=${nextGame.league}`)

        if (!ignore) {
          setGame(nextGame)
          setEvents(eventResponse.data.events || [])
        }
      } catch {
        if (!ignore) {
          setError('Could not load that matchup. It may have been removed from the slate.')
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadGame()

    return () => {
      ignore = true
    }
  }, [id])

  async function submitWatchlist() {
    if (!selectedGame) return

    try {
      await api.post('/watchlist', {
        game: selectedGame._id,
        notes: watchlistForm.notes,
        status: watchlistForm.status,
      })

      setWatchlistModalOpen(false)
      setWatchlistForm({
        notes: '',
        status: 'planned',
      })
    } catch (error) {
      console.error(error)
    }
  }

  const tags = useMemo(() => game?.tags?.length ? game.tags : [game?.league, game?.gameType].filter(Boolean), [game])

  if (loading) {
    return (
      <section className="section-band section-light">
        <div className="container">
          <div className="empty-state">Loading the matchup board...</div>
        </div>
      </section>
    )
  }

  if (error || !game) {
    return (
      <section className="section-band section-light">
        <div className="container">
          <div className="empty-state detail-empty-state">
            <span className="eyebrow">Game Details</span>
            <h1>That matchup is off the board.</h1>
            <p>{error || "The game could not be found."}</p>
            <Link className="btn btn-huddle" to="/games">
              Back to Games
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <>
      <section className="game-detail-hero">
        <div className="container">
          <Link className="detail-back-link" to="/games">
            Back to Games
          </Link>
          <div className="game-detail-grid">
            <div className="detail-copy">
              <div className="detail-kicker-row">
                <span
                  className={`league-badge league-badge-${game.league.toLowerCase()}`}
                >
                  {game.league}
                </span>
                <span className={`status-badge status-${game.status}`}>
                  {statusLabel(game.status)}
                </span>
                {game.stage && <span>{game.stage}</span>}
              </div>
              <h1>{game.title}</h1>
              <p>
                {game.summary ||
                  "A clean matchup card built for your Huddle slate."}
              </p>
              <div className="detail-actions">
                <button
                  className="btn btn-huddle"
                  type="button"
                  onClick={() => {
                    setSelectedGame(game);
                    setWatchlistModalOpen(true);
                  }}
                >
                  Watchlist Ready
                </button>
                <a className="btn btn-outline-light" href="#matchup-read">
                  Read Matchup
                </a>
              </div>
            </div>

            <div
              className="detail-matchup-card"
              aria-label={`${game.title} matchup`}
            >
              <MatchupMedia
                className="detail-matchup-media"
                imageUrl={game.imageUrl}
                league={game.league}
                status={statusLabel(game.status)}
                title={game.title}
                subtitle={game.stage}
                awayTeam={game.awayTeam}
                homeTeam={game.homeTeam}
              />
              <TeamPanel side="Away" team={game.awayTeam} />
              <div className="detail-versus">AT</div>
              <TeamPanel side="Home" team={game.homeTeam} />
            </div>
          </div>
        </div>
      </section>

      <section className="section-band section-light detail-section">
        <div className="container">
          <div className="detail-meta-grid">
            <div className="detail-meta-card">
              <span>Start Time</span>
              <strong>{formatDetailTime(game.startsAt)}</strong>
            </div>
            <div className="detail-meta-card">
              <span>Venue</span>
              <strong>{game.venue || "Venue TBD"}</strong>
            </div>
            <div className="detail-meta-card">
              <span>Broadcast</span>
              <strong>{game.broadcast || "Broadcast TBD"}</strong>
            </div>
            <div className="detail-meta-card">
              <span>Slate Type</span>
              <strong>{game.gameType || "matchup"}</strong>
            </div>
          </div>

          <div className="detail-content-grid">
            <article className="detail-story-card" id="matchup-read">
              <span className="eyebrow">Matchup Read</span>
              <h2>Why this one is on the board</h2>
              <p>
                {matchupRead(game)}
              </p>
              <div className="tag-row">
                {tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </article>

            <aside className="detail-side-stack">
              <div className="detail-story-card compact">
                <span className="eyebrow">Slate Fit</span>
                <h3>{game.league} matchup info</h3>
                <p>
                  {game.broadcast || "Broadcast TBD"} coverage from{" "}
                  {game.venue || "venue TBD"} with{" "}
                  {game.stage || "slate"} context.
                </p>
              </div>

              {events.length > 0 && (
                <div className="detail-story-card compact">
                  <span className="eyebrow">Related Event</span>
                  <h3>Also on the board</h3>
                  {events.map((event) => (
                    <div className="related-event-row" key={event._id}>
                      <img src={event.logoUrl} alt="" />
                      <div>
                        <strong>{event.title}</strong>
                        <span>{event.venue || event.broadcast}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
        {watchlistModalOpen && (
          <div className="modal-overlay">
            <div className="favorite-modal">
              <h2>Add to Watchlist</h2>

              <p>{selectedGame?.title}</p>

              <label>
                Notes
                <textarea
                  value={watchlistForm.notes}
                  onChange={(event) =>
                    setWatchlistForm((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                />
              </label>
              <br></br>
              <label>
                Status
                <select
                  value={watchlistForm.status}
                  onChange={(event) =>
                    setWatchlistForm((current) => ({
                      ...current,
                      status: event.target.value,
                    }))
                  }
                >
                  <option value="planned">Planned</option>
                  <option value="watching">Watching</option>
                  <option value="watched">Watched</option>
                  <option value="skipped">Skipped</option>
                </select>
              </label>

              <div className="modal-actions">
                <button className="btn btn-huddle" onClick={submitWatchlist}>
                  Add to Watchlist
                </button>

                <button
                  className="btn btn-outline-dark"
                  onClick={() => setWatchlistModalOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

export default GameDetailsPage
