import { useEffect, useMemo, useState } from 'react'
import PageHero from '../components/PageHero'
import api from '../api/client'

const leagues = ['ALL', 'NBA', 'MLB', 'NHL', 'NFL']
const teamLeagues = ['NBA', 'MLB', 'NHL', 'NFL']
const leagueLogos = {
  NBA: '/assets/leagues/nba-logo.jpg',
  MLB: '/assets/leagues/mlb-logo.jpg',
  NHL: '/assets/leagues/nhl-logo.jpg',
  NFL: '/assets/leagues/nfl-logo.jpg',
}

const emptyTeamForm = {
  name: '',
  shortName: '',
  abbreviation: '',
  league: 'NBA',
  city: '',
  logoUrl: leagueLogos.NBA,
  primaryColor: '#101828',
  secondaryColor: '#e5e7eb',
  conference: '',
  division: '',
}

function TeamsPage({ user }) {
  const [teams, setTeams] = useState([])
  const [selectedLeague, setSelectedLeague] = useState('ALL')
  const [selectedConference, setSelectedConference] = useState('ALL')
  const [selectedDivision, setSelectedDivision] = useState('ALL')
  const [search, setSearch] = useState('')
  const [teamForm, setTeamForm] = useState(emptyTeamForm)
  const [editingTeamId, setEditingTeamId] = useState('')
  const [savingTeam, setSavingTeam] = useState(false)
  const [adminMessage, setAdminMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [favoriteModalOpen, setFavoriteModalOpen] = useState(false)
  const [selectedTeam, setSelectedTeam] = useState(null)
  const [favoriteForm, setFavoriteForm] = useState({
    notes: '',
    priority: 1,
  })
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    let ignore = false

    async function loadTeams() {
      setLoading(true)
      setError('')

      try {
        const { data } = await api.get('/teams')

        if (!ignore) {
          setTeams(data.teams || [])
        }
      } catch (err) {
        if (!ignore) {
          const isDbDown = err.huddle503 || err.response?.status === 503
          setError(
            isDbDown
              ? 'Database is reconnecting — teams will load automatically.'
              : 'Could not load teams yet. Make sure the backend is running.',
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

    loadTeams()

    return () => {
      ignore = true
    }
  }, [refreshKey])

  const visibleTeams = useMemo(() => {
    return teams.filter((team) => {
      const matchesLeague = selectedLeague === 'ALL' || team.league === selectedLeague
      const matchesConference = selectedConference === 'ALL' || team.conference === selectedConference
      const matchesDivision = selectedDivision === 'ALL' || team.division === selectedDivision
      const query = search.trim().toLowerCase()
      const matchesSearch = !query || [team.name, team.city, team.shortName, team.abbreviation]
        .some((value) => value?.toLowerCase().includes(query))

      return matchesLeague && matchesConference && matchesDivision && matchesSearch
    })
  }, [teams, selectedConference, selectedDivision, selectedLeague, search])

  const conferenceOptions = useMemo(() => {
    const matchingTeams = teams.filter((team) => selectedLeague === 'ALL' || team.league === selectedLeague)
    return ['ALL', ...new Set(matchingTeams.map((team) => team.conference).filter(Boolean).sort())]
  }, [teams, selectedLeague])

  const divisionOptions = useMemo(() => {
    const matchingTeams = teams.filter((team) => {
      const matchesLeague = selectedLeague === 'ALL' || team.league === selectedLeague
      const matchesConference = selectedConference === 'ALL' || team.conference === selectedConference

      return matchesLeague && matchesConference
    })
    return ['ALL', ...new Set(matchingTeams.map((team) => team.division).filter(Boolean).sort())]
  }, [selectedConference, selectedLeague, teams])

  function updateTeamForm(field, value) {
    setTeamForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'league' ? { logoUrl: leagueLogos[value] || current.logoUrl } : {}),
    }))
  }

  function resetTeamForm() {
    setTeamForm(emptyTeamForm)
    setEditingTeamId('')
    setAdminMessage('')
  }

  function startEditingTeam(team) {
    setEditingTeamId(team._id)
    setTeamForm({
      name: team.name,
      shortName: team.shortName,
      abbreviation: team.abbreviation,
      league: team.league,
      city: team.city,
      logoUrl: team.logoUrl || leagueLogos[team.league],
      primaryColor: team.primaryColor || '#101828',
      secondaryColor: team.secondaryColor || '#e5e7eb',
      conference: team.conference || '',
      division: team.division || '',
    })
    setAdminMessage('')
  }

  async function handleTeamSubmit(event) {
    event.preventDefault()
    setSavingTeam(true)
    setAdminMessage('')

    try {
      if (editingTeamId) {
        await api.put(`/teams/${editingTeamId}`, teamForm)
        setAdminMessage('Team updated in the directory.')
      } else {
        await api.post('/teams', teamForm)
        setAdminMessage('Team added to the directory.')
      }

      resetTeamForm()
      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setAdminMessage(requestError?.response?.data?.message || 'Team could not be saved.')
    } finally {
      setSavingTeam(false)
    }
  }

  async function handleDeleteTeam(teamId) {
    setSavingTeam(true)
    setAdminMessage('')

    try {
      await api.delete(`/teams/${teamId}`)
      setAdminMessage('Team removed from the directory.')

      if (editingTeamId === teamId) {
        resetTeamForm()
      }

      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setAdminMessage(requestError?.response?.data?.message || 'Team could not be removed.')
    } finally {
      setSavingTeam(false)
    }
  }

  async function submitFavorite() {
  if (!selectedTeam) return

  try {
    await api.post('/favorites', {
      team: selectedTeam._id,
      notes: favoriteForm.notes,
      priority: favoriteForm.priority,
    })

    setFavoriteModalOpen(false)

    setFavoriteForm({
      notes: '',
      priority: 1,
    })

  } catch (error) {
    console.error(error)
  }
}

  return (
    <>
      <PageHero
        eyebrow="Teams"
        title="Pick your teams. Build your board."
      >
        Search every league lane, save the teams you follow, and keep your
        Huddle locked on the matchups that matter.
      </PageHero>

      <section className="section-band section-light">
        <div className="container">
          <div className="teams-toolbar">
            <div className="league-filter-bar" aria-label="Team league filters">
              {leagues.map((league) => (
                <button
                  className={selectedLeague === league ? "active" : ""}
                  key={league}
                  type="button"
                  onClick={() => {
                    setSelectedLeague(league);
                    setSelectedConference("ALL");
                    setSelectedDivision("ALL");
                  }}
                >
                  {league}
                </button>
              ))}
            </div>

            <label className="team-search">
              <span>Search teams</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Try Cubs, Lakers, Buffalo..."
              />
            </label>

            <label className="team-search team-select">
              <span>Conference</span>
              <select
                value={selectedConference}
                onChange={(event) => {
                  setSelectedConference(event.target.value);
                  setSelectedDivision("ALL");
                }}
              >
                {conferenceOptions.map((conference) => (
                  <option key={conference} value={conference}>
                    {conference === "ALL" ? "All conferences" : conference}
                  </option>
                ))}
              </select>
            </label>

            <label className="team-search team-select">
              <span>Division</span>
              <select
                value={selectedDivision}
                onChange={(event) => setSelectedDivision(event.target.value)}
              >
                {divisionOptions.map((division) => (
                  <option key={division} value={division}>
                    {division === "ALL" ? "All divisions" : division}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loading && <div className="empty-state">Loading teams...</div>}
          {error && <div className="form-error">{error}</div>}

          {!loading && !error && (
            <>
              {isAdmin && (
                <section className="admin-crud-panel team-manager-panel">
                  <div className="admin-crud-copy">
                    <span className="eyebrow">Admin Team Manager</span>
                    <h2>{editingTeamId ? "Update this team" : "Add a team"}</h2>
                    <p>
                      Keep the team directory sharp for favorites, matchup
                      cards, and dashboard reads.
                    </p>
                  </div>

                  <form className="crud-form" onSubmit={handleTeamSubmit}>
                    <label>
                      League
                      <select
                        value={teamForm.league}
                        onChange={(event) =>
                          updateTeamForm("league", event.target.value)
                        }
                      >
                        {teamLeagues.map((league) => (
                          <option key={league} value={league}>
                            {league}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Abbreviation
                      <input
                        value={teamForm.abbreviation}
                        onChange={(event) =>
                          updateTeamForm("abbreviation", event.target.value)
                        }
                        placeholder="BOS"
                        required
                      />
                    </label>
                    <label>
                      City
                      <input
                        value={teamForm.city}
                        onChange={(event) =>
                          updateTeamForm("city", event.target.value)
                        }
                        placeholder="Boston"
                        required
                      />
                    </label>
                    <label>
                      Short name
                      <input
                        value={teamForm.shortName}
                        onChange={(event) =>
                          updateTeamForm("shortName", event.target.value)
                        }
                        placeholder="Celtics"
                        required
                      />
                    </label>
                    <label className="crud-span-2">
                      Team name
                      <input
                        value={teamForm.name}
                        onChange={(event) =>
                          updateTeamForm("name", event.target.value)
                        }
                        placeholder="Boston Celtics"
                        required
                      />
                    </label>
                    <label>
                      Conference
                      <input
                        value={teamForm.conference}
                        onChange={(event) =>
                          updateTeamForm("conference", event.target.value)
                        }
                        placeholder="Eastern"
                      />
                    </label>
                    <label>
                      Division
                      <input
                        value={teamForm.division}
                        onChange={(event) =>
                          updateTeamForm("division", event.target.value)
                        }
                        placeholder="Atlantic"
                      />
                    </label>
                    <label className="crud-span-2">
                      Logo path
                      <input
                        value={teamForm.logoUrl}
                        onChange={(event) =>
                          updateTeamForm("logoUrl", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Primary color
                      <input
                        type="color"
                        value={teamForm.primaryColor}
                        onChange={(event) =>
                          updateTeamForm("primaryColor", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Secondary color
                      <input
                        type="color"
                        value={teamForm.secondaryColor}
                        onChange={(event) =>
                          updateTeamForm("secondaryColor", event.target.value)
                        }
                      />
                    </label>

                    <div className="crud-actions crud-span-2">
                      <button
                        className="btn btn-huddle"
                        type="submit"
                        disabled={savingTeam}
                      >
                        {savingTeam
                          ? "Saving..."
                          : editingTeamId
                            ? "Update Team"
                            : "Add Team"}
                      </button>
                      {editingTeamId && (
                        <button
                          className="btn btn-outline-dark"
                          type="button"
                          onClick={resetTeamForm}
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

              <div className="team-directory">
                {visibleTeams.map((team) => (
                  <article className="team-card" key={team._id}>
                    <div
                      className="team-card-stripe"
                      style={{
                        background: `linear-gradient(135deg, ${team.primaryColor}, ${team.secondaryColor})`,
                      }}
                    />
                    <div className="team-logo-lockup">
                      <img src={team.logoUrl} alt="" />
                      <span>{team.league}</span>
                    </div>
                    <button
                      className="team-favorite-ready"
                      type="button"
                      onClick={() => {
                        setSelectedTeam(team);
                        setFavoriteModalOpen(true);
                      }}
                      aria-label={`Favorite ${team.name}`}
                    >
                      ☆
                    </button>
                    <h2>{team.name}</h2>
                    <p>
                      {team.conference} {team.division}
                    </p>
                    <div className="team-card-footer">
                      <strong>{team.abbreviation}</strong>
                      <span>{team.city}</span>
                    </div>
                    {isAdmin && (
                      <div className="team-admin-actions">
                        <button
                          className="btn btn-outline-dark btn-sm"
                          type="button"
                          onClick={() => startEditingTeam(team)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-remove btn-sm"
                          type="button"
                          onClick={() => handleDeleteTeam(team._id)}
                          disabled={savingTeam}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </article>
                ))}

                {visibleTeams.length === 0 && (
                  <div className="empty-state">
                    No teams match that search yet.
                  </div>
                )}
              </div>
              {favoriteModalOpen && (
                      <div className="modal-overlay">
                        <div className="favorite-modal">
                          <h2>Add Favorite</h2>

                          <p>{selectedTeam?.name}</p>

                          <label>
                            Notes
                            <textarea
                              value={favoriteForm.notes}
                              onChange={(event) =>
                                setFavoriteForm((current) => ({
                                  ...current,
                                  notes: event.target.value,
                                }))
                              }
                            />
                          </label>
                          <br></br>
                          <label>
                            Priority
                            <select
                              value={favoriteForm.priority}
                              onChange={(event) =>
                                setFavoriteForm((current) => ({
                                  ...current,
                                  priority: Number(event.target.value),
                                }))
                              }
                            >
                              <option value={1}>1</option>
                              <option value={2}>2</option>
                              <option value={3}>3</option>
                              <option value={4}>4</option>
                              <option value={5}>5</option>
                            </select>
                          </label>

                          <div className="modal-actions">
                            <button
                              className="btn btn-huddle"
                              onClick={submitFavorite}
                            >
                              Save Favorite
                            </button>

                            <button
                              className="btn btn-outline-dark"
                              onClick={() => setFavoriteModalOpen(false)}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
            </>
          )}
        </div>
      </section>
    </>
  );
}

export default TeamsPage
