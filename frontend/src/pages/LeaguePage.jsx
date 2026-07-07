import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import MatchupMedia from '../components/MatchupMedia'
import api from '../api/client'
import { enrichEvent, formatEventRange } from '../utils/eventHelpers'

const leagueConfig = {
  NBA: {
    logo: '/assets/leagues/nba-logo.jpg',
    eyebrow: 'NBA Lane',
    title: 'Playoff matchups, star pressure, and prime-time swings.',
    copy: 'Built for fast reads on the series that shape the night.',
    note: 'Postseason board',
  },
  MLB: {
    logo: '/assets/leagues/mlb-logo.jpg',
    eyebrow: 'MLB Lane',
    title: 'Nightly baseball without digging through the whole schedule.',
    copy: 'Regular-season rhythm, late slates, and ballpark context in one place.',
    note: 'Daily slate',
  },
  NHL: {
    logo: '/assets/leagues/nhl-logo.jpg',
    eyebrow: 'NHL Lane',
    title: 'Cup chase games with the right amount of edge.',
    copy: 'Second-round playoff cards, broadcast info, and clean matchup reads.',
    note: 'Stanley Cup lane',
  },
  NFL: {
    logo: '/assets/leagues/nfl-logo.jpg',
    eyebrow: 'NFL Lane',
    title: 'AFC and NFC boards built for the offseason.',
    copy: 'Division lanes, schedule watch, roster storylines, and favorites-ready team context.',
    note: 'Offseason board',
  },
  PGA: {
    logo: '/assets/leagues/pga-logo.svg',
    eyebrow: 'PGA Lane',
    title: 'Tournament coverage for the weekend board.',
    copy: 'Golf gets its own event lane with venues, broadcasts, and field notes.',
    note: 'Weekend coverage',
  },
}

function formatLeagueTime(value) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function matchupLabel(game) {
  return `${game.awayTeam?.abbreviation || 'TBD'} at ${game.homeTeam?.abbreviation || 'TBD'}`
}

function LeaguePage() {
  const { league = 'NBA' } = useParams()
  const activeLeague = league.toUpperCase()
  const config = leagueConfig[activeLeague] || leagueConfig.NBA
  const [games, setGames] = useState([])
  const [events, setEvents] = useState([])
  const [teams, setTeams] = useState([])
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false

    async function loadLeague() {
      setLoading(true)
      setError('')

      try {
        const [{ data: gameData }, { data: eventData }, { data: teamData }] = await Promise.all([
          api.get(`/games?league=${activeLeague}`),
          api.get(`/events?league=${activeLeague}`),
          activeLeague === 'PGA' ? Promise.resolve({ data: { teams: [] } }) : api.get(`/teams?league=${activeLeague}`),
        ])

        if (!ignore) {
          setGames(gameData.games || [])
          setEvents(eventData.events || [])
          setTeams(teamData.teams || [])
        }
      } catch {
        if (!ignore) {
          setError('Could not load this league lane yet. Make sure the backend is running.')
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadLeague()

    return () => {
      ignore = true
    }
  }, [activeLeague])

  const featuredGame = useMemo(() => games[0], [games])
  const featuredEvent = useMemo(() => events[0], [events])
  const spotlightItem = featuredGame || featuredEvent

  return (
    <>
      <section className={`league-page-hero league-page-${activeLeague.toLowerCase()}`}>
        <div className="container league-page-hero-grid">
          <div>
            <div className="league-hero-lockup">
              <img src={config.logo} alt="" />
              <span>{config.eyebrow}</span>
            </div>
            <h1>{config.title}</h1>
            <p>{config.copy}</p>
            <div className="league-hero-actions">
              <Link className="btn btn-huddle" to={`/games?league=${activeLeague}`}>Open Slate</Link>
              <Link className="btn btn-outline-light" to="/teams">Team Directory</Link>
            </div>
          </div>
          <div className="league-feature-panel">
            <MatchupMedia
              imageUrl={spotlightItem?.imageUrl}
              league={activeLeague}
              status={spotlightItem?.status?.toUpperCase()}
              title={featuredGame?.title || featuredEvent?.title || `${activeLeague} board is ready`}
              subtitle={config.note}
              awayTeam={featuredGame?.awayTeam}
              homeTeam={featuredGame?.homeTeam}
            />
            <div>
              <span>{config.note}</span>
              <strong>{featuredGame?.title || featuredEvent?.title || `${activeLeague} board is ready`}</strong>
              <p>{featuredGame?.summary || featuredEvent?.summary || 'The active board keeps this league lane ready for your next save.'}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-band section-light league-page-section">
        <div className="container">
          {loading && <div className="empty-state">Loading {activeLeague}...</div>}
          {error && <div className="form-error">{error}</div>}

          {!loading && !error && (
            <>
              <div className="league-page-stats">
                <div><strong>{games.length}</strong><span>matchups</span></div>
                <div><strong>{events.length}</strong><span>event lanes</span></div>
                <div><strong>{teams.length || 'PGA'}</strong><span>{activeLeague === 'PGA' ? 'field coverage' : 'teams'}</span></div>
              </div>

              <div className="league-page-layout">
                <div className="league-page-main">
                  <div className="section-heading">
                    <span className="eyebrow">{activeLeague} Slate</span>
                    <h2>{activeLeague === 'PGA' ? 'Featured tournament coverage' : 'Matchups with more visual context.'}</h2>
                  </div>

                  {games.map((game) => (
                    <article className="league-matchup-card" key={game._id}>
                      <MatchupMedia
                        imageUrl={game.imageUrl}
                        league={game.league}
                        status={game.status === 'scheduled' ? 'UPCOMING' : game.status.toUpperCase()}
                        title={matchupLabel(game)}
                        subtitle={game.stage}
                        awayTeam={game.awayTeam}
                        homeTeam={game.homeTeam}
                      />
                      <div>
                        <div className="game-card-top">
                          <span className={`league-badge league-badge-${game.league.toLowerCase()}`}>{game.league}</span>
                          <span className={`status-badge status-${game.status}`}>{game.status === 'scheduled' ? 'UPCOMING' : game.status.toUpperCase()}</span>
                          <span>{game.stage}</span>
                        </div>
                        <h3>{matchupLabel(game)}</h3>
                        <p>{game.summary}</p>
                        <div className="league-matchup-meta">
                          <span>{formatLeagueTime(game.startsAt)}</span>
                          <span>{game.venue}</span>
                          <span>{game.broadcast}</span>
                        </div>
                        <Link className="btn btn-outline-dark btn-sm" to={`/games/${game._id}`}>View Matchup</Link>
                      </div>
                    </article>
                  ))}

                  {events.map((event) => (
                    <article
                      className="league-matchup-card league-event-card"
                      key={event._id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedEvent(enrichEvent(event))}
                      onKeyDown={(keyEvent) => {
                        if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
                          keyEvent.preventDefault()
                          setSelectedEvent(enrichEvent(event))
                        }
                      }}
                    >
                      <MatchupMedia
                        imageUrl={event.imageUrl}
                        league={event.league}
                        status={event.status.toUpperCase()}
                        title={event.title}
                        subtitle={event.eventType}
                      />
                      <div>
                        <div className="game-card-top">
                          <span className={`league-badge league-badge-${event.league.toLowerCase()}`}>{event.league}</span>
                          <span className={`status-badge status-${event.status}`}>{event.status.toUpperCase()}</span>
                          <span>{event.eventType}</span>
                        </div>
                        <h3>{event.title}</h3>
                        <p>{event.summary}</p>
                        <div className="league-matchup-meta">
                          <span>{formatEventRange(event.startsAt, event.endsAt)}</span>
                          <span>{event.venue}</span>
                          <span>{event.broadcast}</span>
                        </div>
                        <button
                          className="btn btn-outline-dark btn-sm"
                          type="button"
                          onClick={(clickEvent) => {
                            clickEvent.stopPropagation()
                            setSelectedEvent(enrichEvent(event))
                          }}
                        >
                          View Tournament
                        </button>
                      </div>
                    </article>
                  ))}

                  {games.length === 0 && events.length === 0 && (
                    <div className="empty-state">This lane is ready, but no slate items match it yet.</div>
                  )}
                </div>

                <aside className="league-page-side">
                  <div className="side-panel-dark">
                    <span className="eyebrow">League Read</span>
                    <h2>{config.note}</h2>
                    <p>{activeLeague === 'NFL' ? 'AFC and NFC teams stay organized while the live schedule is quiet.' : 'Featured matchups, broadcast windows, and team lanes keep the board easy to scan.'}</p>
                  </div>

                  <div className="league-team-strip">
                    <span className="eyebrow">{activeLeague === 'PGA' ? 'Event Tags' : 'Teams Ready'}</span>
                    {(activeLeague === 'PGA' ? events.flatMap((event) => event.tags || []).slice(0, 8) : teams.slice(0, 8)).map((item) => (
                      typeof item === 'string'
                        ? <span key={item}>{item}</span>
                        : <span key={item._id}>{item.abbreviation}</span>
                    ))}
                  </div>
                </aside>
              </div>
            </>
          )}
        </div>
      </section>

      {selectedEvent && (
        <div
          className="modal-overlay"
          role="presentation"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="pga-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedEvent.title} details`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close-button"
              type="button"
              onClick={() => setSelectedEvent(null)}
              aria-label="Close tournament details"
            >
              ×
            </button>
            <MatchupMedia
              imageUrl={selectedEvent.imageUrl}
              league={selectedEvent.league}
              status={selectedEvent.status?.toUpperCase()}
              title={selectedEvent.title}
              subtitle={selectedEvent.eventType}
            />
            <div className="pga-detail-body">
              <span className="eyebrow">Tournament Card</span>
              <h2>{selectedEvent.title}</h2>
              <p>{selectedEvent.summary}</p>
              <div className="pga-detail-grid">
                <div>
                  <span>Dates</span>
                  <strong>{formatEventRange(selectedEvent.startsAt, selectedEvent.endsAt)}</strong>
                </div>
                <div>
                  <span>Course</span>
                  <strong>{selectedEvent.venue}</strong>
                </div>
                <div>
                  <span>Location</span>
                  <strong>{selectedEvent.location}</strong>
                </div>
                <div>
                  <span>Broadcast</span>
                  <strong>{selectedEvent.broadcast}</strong>
                </div>
              </div>
              <div className="pga-course-note">
                <span>Course read</span>
                <p>{selectedEvent.courseDetails || selectedEvent.fieldNotes}</p>
              </div>
              <div className="pga-field-list">
                <span>Players to watch</span>
                <div>
                  {(selectedEvent.competitors || []).map((player) => (
                    <strong key={player}>{player}</strong>
                  ))}
                </div>
              </div>
              {selectedEvent.fieldNotes && (
                <p className="pga-field-note">{selectedEvent.fieldNotes}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default LeaguePage
