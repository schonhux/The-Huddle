import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PageHero from '../components/PageHero'
import MatchupMedia from '../components/MatchupMedia'
import api from '../api/client'
import { enrichEvent, formatEventRange } from '../utils/eventHelpers'
import { PlayoffBracketPreview, PlayoffBracketModal } from '../components/PlayoffBracket'

const leagues = ['ALL', 'NBA', 'MLB', 'NHL', 'NFL', 'PGA']
const statuses = ['ALL', 'scheduled', 'live', 'final', 'offseason']
const gameLeagues = ['NBA', 'MLB', 'NHL', 'NFL']
const gameTypes = ['matchup', 'playoff', 'offseason']


const emptyGameForm = {
  league: 'NBA',
  title: '',
  gameType: 'matchup',
  awayTeam: '',
  homeTeam: '',
  startsAt: '',
  status: 'scheduled',
  stage: '',
  venue: '',
  broadcast: '',
  summary: '',
  storyline: '',
  imageUrl: '',
  priority: 5,
  tags: '',
}

function formatGameTime(value) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function teamLabel(team) {
  return team ? team.abbreviation : 'TBD'
}

function statusLabel(status) {
  if (status === 'scheduled') {
    return 'UPCOMING'
  }

  return status.toUpperCase()
}

function toDateTimeInput(value) {
  if (!value) {
    return ''
  }

  const date = new Date(value)
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return offsetDate.toISOString().slice(0, 16)
}

function matchupTitle(game) {
  return `${teamLabel(game.awayTeam)} at ${teamLabel(game.homeTeam)}`
}

function gameCardCopy(game) {
  const teams = matchupTitle(game)
  const stage = game.stage || game.gameType || 'Slate matchup'

  if (game.league === 'NBA' && stage.includes('OKC leads 3-0')) {
    return `${stage}. Oklahoma City has control, and Los Angeles is down to its last clean counterpunch.`
  }

  if (game.league === 'NBA' && stage.includes('CLE leads')) {
    return `${stage}. Cleveland has the series edge, but Detroit can flip the pressure with one road response.`
  }

  if (game.league === 'MLB' && (game.tags || []).includes('rivalry')) {
    return `${teams} brings rivalry weight to the baseball board, with ballpark energy and late-inning volatility.`
  }

  if (game.league === 'NHL' && stage.toLowerCase().includes('series tied')) {
    return `${stage}. Dead-even series, heavy shifts, and the kind of swing game that decides the lane.`
  }

  if (game.league === 'NFL') {
    return 'No fake May football here: schedule watch, division boards, and offseason storylines stay organized.'
  }

  return game.summary || `${stage}. A clean board piece for the current slate.`
}

function GamesPage({ user }) {
  const [searchParams] = useSearchParams()
  const initialLeague = searchParams.get('league')?.toUpperCase()
  const [selectedLeague, setSelectedLeague] = useState(leagues.includes(initialLeague) ? initialLeague : 'ALL')
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [sortMode, setSortMode] = useState('time')
  const [games, setGames] = useState([])
  const [events, setEvents] = useState([])
  const [teams, setTeams] = useState([])
  const [gameForm, setGameForm] = useState(emptyGameForm)
  const [editingGameId, setEditingGameId] = useState('')
  const [savingGame, setSavingGame] = useState(false)
  const [adminMessage, setAdminMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [watchlistModalOpen, setWatchlistModalOpen] = useState(false)
  const [selectedGame, setSelectedGame] = useState(null)
  const [watchlistForm, setWatchlistForm] = useState({
    notes: '',
    status: 'planned',
  })
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [bracketOpen, setBracketOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    let ignore = false

    async function loadSlate() {
      setLoading(true)
      setError('')

      try {
        const leagueQuery = selectedLeague === 'ALL' ? '' : `?league=${selectedLeague}`
        const [{ data: gameData }, { data: eventData }] = await Promise.all([
          api.get(`/games${leagueQuery}`),
          api.get(`/events${leagueQuery}`),
        ])

        if (!ignore) {
          setGames(gameData.games || [])
          setEvents(eventData.events || [])
        }
      } catch (err) {
        if (!ignore) {
          const isDbDown = err.huddle503 || err.response?.status === 503
          setError(
            isDbDown
              ? 'Database is reconnecting — the slate will load automatically.'
              : 'Could not load the sports slate yet. Make sure the backend is running.',
          )
          if (isDbDown) {
            setTimeout(() => { if (!ignore) setRefreshKey((k) => k + 1) }, 5000)
          }
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadSlate()

    return () => {
      ignore = true
    }
  }, [selectedLeague, refreshKey])

  useEffect(() => {
    let ignore = false

    async function loadTeams() {
      if (!isAdmin) {
        return
      }

      try {
        const { data } = await api.get('/teams')

        if (!ignore) {
          setTeams(data.teams || [])
        }
      } catch {
        if (!ignore) {
          setAdminMessage('Teams could not load for the game manager.')
        }
      }
    }

    loadTeams()

    return () => {
      ignore = true
    }
  }, [isAdmin])

  const visibleGames = useMemo(() => {
    return games
      .filter((game) => selectedStatus === 'ALL' || game.status === selectedStatus)
      .filter((game) => {
        const query = search.trim().toLowerCase()

        if (!query) {
          return true
        }

        return [
          game.title,
          game.stage,
          game.venue,
          game.broadcast,
          game.awayTeam?.name,
          game.awayTeam?.abbreviation,
          game.homeTeam?.name,
          game.homeTeam?.abbreviation,
        ].some((value) => value?.toLowerCase().includes(query))
      })
      .sort((first, second) => {
        if (sortMode === 'league') {
          return first.league.localeCompare(second.league) || new Date(first.startsAt) - new Date(second.startsAt)
        }

        return new Date(first.startsAt) - new Date(second.startsAt)
      })
  }, [games, search, selectedStatus, sortMode])

  const featuredGame = useMemo(() => visibleGames[0] || games[0], [games, visibleGames])
  const formTeams = useMemo(
    () => teams.filter((team) => team.league === gameForm.league),
    [gameForm.league, teams],
  )

  function updateGameForm(field, value) {
    setGameForm((current) => {
      const nextForm = { ...current, [field]: value }

      if (field === 'league') {
        nextForm.awayTeam = ''
        nextForm.homeTeam = ''
      }

      return nextForm
    })
  }

  function resetGameForm() {
    setGameForm(emptyGameForm)
    setEditingGameId('')
    setAdminMessage('')
  }

  function startEditingGame(game) {
    setEditingGameId(game._id)
    setGameForm({
      league: game.league,
      title: game.title,
      gameType: game.gameType,
      awayTeam: game.awayTeam?._id || '',
      homeTeam: game.homeTeam?._id || '',
      startsAt: toDateTimeInput(game.startsAt),
      status: game.status,
      stage: game.stage || '',
      venue: game.venue || '',
      broadcast: game.broadcast || '',
      summary: game.summary || '',
      storyline: game.storyline || '',
      imageUrl: game.imageUrl || '',
      priority: game.priority || 5,
      tags: game.tags?.join(', ') || '',
    })
    setAdminMessage('')
  }

  async function handleGameSubmit(event) {
    event.preventDefault()
    setSavingGame(true)
    setAdminMessage('')

    try {
      const payload = {
        ...gameForm,
        priority: Number(gameForm.priority),
      }

      if (editingGameId) {
        await api.put(`/games/${editingGameId}`, payload)
        setAdminMessage('Game updated on the slate.')
      } else {
        await api.post('/games', payload)
        setAdminMessage('Game added to the slate.')
      }

      resetGameForm()
      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setAdminMessage(requestError?.response?.data?.message || 'Game could not be saved.')
    } finally {
      setSavingGame(false)
    }
  }

  async function handleDeleteGame(gameId) {
    setSavingGame(true)
    setAdminMessage('')

    try {
      await api.delete(`/games/${gameId}`)
      setAdminMessage('Game removed from the slate.')

      if (editingGameId === gameId) {
        resetGameForm()
      }

      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setAdminMessage(requestError?.response?.data?.message || 'Game could not be removed.')
    } finally {
      setSavingGame(false)
    }
  }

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

  return (
    <>
      <PageHero eyebrow="Games" title="Today’s slate, without the clutter.">
        NBA and NHL playoff cards, active MLB matchups, PGA tournament coverage,
        and a realistic NFL offseason lane.
      </PageHero>

      <section className="section-band section-light slate-section">
        <div className="container">
          <div className="slate-control-panel">
            <div className="league-filter-bar" aria-label="League filters">
              {leagues.map((league) => (
                <button
                  className={selectedLeague === league ? "active" : ""}
                  key={league}
                  type="button"
                  onClick={() => setSelectedLeague(league)}
                >
                  {league}
                </button>
              ))}
            </div>

            <div className="slate-tools">
              <label>
                <span>Search slate</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Try Lakers, Fenway, playoffs..."
                />
              </label>
              <label>
                <span>Status</span>
                <select
                  value={selectedStatus}
                  onChange={(event) => setSelectedStatus(event.target.value)}
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status === "ALL" ? "All" : statusLabel(status)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Sort</span>
                <select
                  value={sortMode}
                  onChange={(event) => setSortMode(event.target.value)}
                >
                  <option value="time">Start time</option>
                  <option value="league">League</option>
                </select>
              </label>
            </div>
          </div>

          {loading && <div className="empty-state">Loading the slate...</div>}
          {error && <div className="form-error">{error}</div>}

          {!loading && !error && (
            <>
              {isAdmin && (
                <section className="admin-crud-panel game-manager-panel">
                  <div className="admin-crud-copy">
                    <span className="eyebrow">Admin Game Manager</span>
                    <h2>
                      {editingGameId
                        ? "Update this matchup"
                        : "Add a game to the slate"}
                    </h2>
                    <p>
                      Keep the public board current with fresh matchups,
                      broadcast notes, and matchup reads.
                    </p>
                  </div>

                  <form className="crud-form" onSubmit={handleGameSubmit}>
                    <label>
                      League
                      <select
                        value={gameForm.league}
                        onChange={(event) =>
                          updateGameForm("league", event.target.value)
                        }
                      >
                        {gameLeagues.map((league) => (
                          <option key={league} value={league}>
                            {league}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Type
                      <select
                        value={gameForm.gameType}
                        onChange={(event) =>
                          updateGameForm("gameType", event.target.value)
                        }
                      >
                        {gameTypes.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Status
                      <select
                        value={gameForm.status}
                        onChange={(event) =>
                          updateGameForm("status", event.target.value)
                        }
                      >
                        {statuses
                          .filter((status) => status !== "ALL")
                          .map((status) => (
                            <option key={status} value={status}>
                              {statusLabel(status)}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label>
                      Start
                      <input
                        type="datetime-local"
                        value={gameForm.startsAt}
                        onChange={(event) =>
                          updateGameForm("startsAt", event.target.value)
                        }
                        required
                      />
                    </label>
                    <label className="crud-span-2">
                      Title
                      <input
                        value={gameForm.title}
                        onChange={(event) =>
                          updateGameForm("title", event.target.value)
                        }
                        placeholder="Detroit Pistons at Cleveland Cavaliers"
                        required
                      />
                    </label>
                    <label>
                      Away team
                      <select
                        value={gameForm.awayTeam}
                        onChange={(event) =>
                          updateGameForm("awayTeam", event.target.value)
                        }
                      >
                        <option value="">TBD</option>
                        {formTeams.map((team) => (
                          <option key={team._id} value={team._id}>
                            {team.abbreviation} - {team.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Home team
                      <select
                        value={gameForm.homeTeam}
                        onChange={(event) =>
                          updateGameForm("homeTeam", event.target.value)
                        }
                      >
                        <option value="">TBD</option>
                        {formTeams.map((team) => (
                          <option key={team._id} value={team._id}>
                            {team.abbreviation} - {team.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Stage
                      <input
                        value={gameForm.stage}
                        onChange={(event) =>
                          updateGameForm("stage", event.target.value)
                        }
                        placeholder="Eastern Semifinals, Game 3"
                      />
                    </label>
                    <label>
                      Venue
                      <input
                        value={gameForm.venue}
                        onChange={(event) =>
                          updateGameForm("venue", event.target.value)
                        }
                        placeholder="Rocket Arena"
                      />
                    </label>
                    <label>
                      Broadcast
                      <input
                        value={gameForm.broadcast}
                        onChange={(event) =>
                          updateGameForm("broadcast", event.target.value)
                        }
                        placeholder="NBC / Peacock"
                      />
                    </label>
                    <label>
                      Priority
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={gameForm.priority}
                        onChange={(event) =>
                          updateGameForm("priority", event.target.value)
                        }
                      />
                    </label>
                    <label className="crud-span-2">
                      Summary
                      <textarea
                        value={gameForm.summary}
                        onChange={(event) =>
                          updateGameForm("summary", event.target.value)
                        }
                        placeholder="Short public card summary"
                      />
                    </label>
                    <label className="crud-span-2">
                      Storyline
                      <textarea
                        value={gameForm.storyline}
                        onChange={(event) =>
                          updateGameForm("storyline", event.target.value)
                        }
                        placeholder="Featured read / matchup note"
                      />
                    </label>
                    <label className="crud-span-2">
                      Image URL
                      <input
                        value={gameForm.imageUrl}
                        onChange={(event) =>
                          updateGameForm("imageUrl", event.target.value)
                        }
                        placeholder="det-cle.jpg"
                      />
                    </label>
                    <label className="crud-span-2">
                      Tags
                      <input
                        value={gameForm.tags}
                        onChange={(event) =>
                          updateGameForm("tags", event.target.value)
                        }
                        placeholder="playoffs, prime time"
                      />
                    </label>

                    <div className="crud-actions crud-span-2">
                      <button
                        className="btn btn-huddle"
                        type="submit"
                        disabled={savingGame}
                      >
                        {savingGame
                          ? "Saving..."
                          : editingGameId
                            ? "Update Game"
                            : "Add Game"}
                      </button>
                      {editingGameId && (
                        <button
                          className="btn btn-outline-dark"
                          type="button"
                          onClick={resetGameForm}
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    {adminMessage && (
                      <p className="crud-message crud-span-2">{adminMessage}</p>
                    )}
                  </form>
                </section>
              )}

              <PlayoffBracketPreview league={selectedLeague} onOpen={() => setBracketOpen(true)} />

              <div className="slate-layout">
                <div className="slate-main">
                  {visibleGames.map((game) => (
                    <article className="game-card" key={game._id}>
                      <MatchupMedia
                        className="game-card-media"
                        imageUrl={game.imageUrl}
                        league={game.league}
                        status={statusLabel(game.status)}
                        title={matchupTitle(game)}
                        subtitle={game.stage}
                        awayTeam={game.awayTeam}
                        homeTeam={game.homeTeam}
                      />

                      <div className="matchup-row">
                        <div>
                          <img src={game.awayTeam?.logoUrl} alt="" />
                          <strong>{teamLabel(game.awayTeam)}</strong>
                          <span>{game.awayTeam?.shortName}</span>
                        </div>
                        <p>at</p>
                        <div>
                          <img src={game.homeTeam?.logoUrl} alt="" />
                          <strong>{teamLabel(game.homeTeam)}</strong>
                          <span>{game.homeTeam?.shortName}</span>
                        </div>
                      </div>

                      <div className="game-meta-grid">
                        <span>{formatGameTime(game.startsAt)}</span>
                        <span>{game.venue}</span>
                        <span>{game.broadcast}</span>
                      </div>

                      <p>{gameCardCopy(game)}</p>

                      <div className="game-actions">
                        <button
                          className="btn btn-huddle btn-sm"
                          type="button"
                          onClick={() => {
                            setSelectedGame(game);
                            setWatchlistModalOpen(true);
                          }}
                        >
                          Watchlist Ready
                        </button>
                        <Link
                          className="btn btn-outline-dark btn-sm"
                          to={`/games/${game._id}`}
                        >
                          View Matchup
                        </Link>
                        {isAdmin && (
                          <>
                            <button
                              className="btn btn-outline-dark btn-sm"
                              type="button"
                              onClick={() => startEditingGame(game)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-remove btn-sm"
                              type="button"
                              onClick={() => handleDeleteGame(game._id)}
                              disabled={savingGame}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  ))}

                  {visibleGames.length === 0 && (
                    <div className="empty-state">
                      No matchups fit those filters yet. Try another league,
                      status, or search.
                    </div>
                  )}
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
                        <button
                          className="btn btn-huddle"
                          onClick={submitWatchlist}
                        >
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

                <aside className="slate-side">
                  <div className="side-panel-dark">
                    <span className="eyebrow">Featured Read</span>
                    <h2>{featuredGame?.title || "The board is warming up"}</h2>
                    <p>
                      {featuredGame?.storyline ||
                        "Add a matchup to unlock featured reads here."}
                    </p>
                  </div>

                  {events.map((event) => (
                    <article
                      className="event-card event-card-clickable"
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
                        className="event-card-media"
                        imageUrl={event.imageUrl}
                        league={event.league}
                        status={event.status.toUpperCase()}
                        title={event.title}
                        subtitle={event.eventType}
                      />
                      <div>
                        <img src={event.logoUrl} alt="" />
                        <span>{event.league}</span>
                      </div>
                      <h3>{event.title}</h3>
                      <p>{event.summary}</p>
                      <small>
                        {event.venue} • {event.broadcast}
                      </small>
                      <button
                        className="btn btn-outline-dark btn-sm event-detail-button"
                        type="button"
                          onClick={(clickEvent) => {
                            clickEvent.stopPropagation()
                            setSelectedEvent(enrichEvent(event))
                          }}
                        >
                        View Tournament
                      </button>
                    </article>
                  ))}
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

      {bracketOpen && (
        <PlayoffBracketModal
          league={selectedLeague}
          onClose={() => setBracketOpen(false)}
        />
      )}
    </>
  );
}

export default GamesPage
