import { useEffect, useMemo, useState } from "react";
import PageHero from "../components/PageHero";
import { Link, useNavigate } from "react-router-dom";
import MatchupMedia from "../components/MatchupMedia";
import api from "../api/client";


const statuses = ['ALL', 'scheduled', 'live', 'final', 'offseason']
const gameLeagues = ['NBA', 'MLB', 'NHL', 'NFL']
const gameTypes = ['matchup', 'playoff', 'offseason']
const leagueLogos = {
  NBA: '/assets/leagues/nba-logo.jpg',
  MLB: '/assets/leagues/mlb-logo.jpg',
  NHL: '/assets/leagues/nhl-logo.jpg',
  NFL: '/assets/leagues/nfl-logo.jpg',
}
const teamLeagues = ['NBA', 'MLB', 'NHL', 'NFL']

const priorityLabels = {
  1: "Top shelf",
  2: "Daily check",
  3: "Regular follow",
  4: "Casual follow",
  5: "Keep around",
};

const emptyGameForm = {
    league: "NBA",
    title: "",
    gameType: "matchup",
    awayTeam: "",
    homeTeam: "",
    startsAt: "",
    status: "scheduled",
    stage: "",
    venue: "",
    broadcast: "",
    summary: "",
    storyline: "",
    imageUrl: "",
    priority: 5,
    tags: "",
  };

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

function DashboardPage({ eyebrow, title, children, user }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [savingGame, setSavingGame] = useState(false);
  const [adminMessage, setAdminMessage] = useState("");
  const [editingGameId, setEditingGameId] = useState("");
  const [gameForm, setGameForm] = useState(emptyGameForm);
  const [editingTeamId, setEditingTeamId] = useState("");
  const [teamForm, setTeamForm] = useState(emptyTeamForm);
  const [savingTeam, setSavingTeam] = useState(false)
  const [favorites, setFavorites] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [users, setUsers] = useState([]);
  const [games, setGames] = useState([]);
  const [events, setEvents] = useState([]);
  const [teams, setTeams] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const isAdmin = user?.role === "admin";
  const [selectedFavorite, setSelectedFavorite] = useState(null);
  const [favoriteModalOpen, setFavoriteModalOpen] = useState(false);
  const [favoriteCertainty, setFavoriteCertainty] = useState(false);
  const [favoriteForm, setFavoriteForm] = useState({
    notes: "",
    priority: 1,
  });
  const [selectedWatchlist, setSelectedWatchlist] = useState(null);
  const [watchlistModalOpen, setWatchlistModalOpen] = useState(false);
  const [watchlistCertainty, setWatchlistCertainty] = useState(false);
  const [watchlistForm, setWatchlistForm] = useState({
    notes: "",
    status: "planned",
  });

  function formatGameTime(value) {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));
  }

  function teamLabel(team) {
    return team?.abbreviation || "TBD";
  }

  function statusLabel(status) {
    if (!status) return "UNKNOWN";

    if (status === "scheduled") {
      return "UPCOMING";
    }

    return status.toUpperCase();
  }

  function toDateTimeInput(value) {
    if (!value) {
      return "";
    }

    const date = new Date(value);
    const offsetDate = new Date(
      date.getTime() - date.getTimezoneOffset() * 60000,
    );
    return offsetDate.toISOString().slice(0, 16);
  }

  function matchupTitle(game) {
    if (!game) return "Unknown matchup";
    return `${teamLabel(game.awayTeam)} at ${teamLabel(game.homeTeam)}`;
  }

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);

        const [favoritesRes, watchlistRes, usersRes, gamesRes, teamsRes, eventsRes] =
          await Promise.all([
            api.get("/favorites"),
            api.get("/watchlist"),
            isAdmin ? api.get("/auth/users") : Promise.resolve({ data: { users: [] } }),
            api.get("/games"),
            api.get("/teams"),
            api.get("/events"),
          ]);

        setFavorites(favoritesRes.data.favorites || []);
        setWatchlist(watchlistRes.data.watchlist || []);
        setUsers(usersRes.data.users || []);
        setGames(gamesRes.data.games || []);
        setTeams(teamsRes.data.teams || []);
        setEvents(eventsRes.data.events || []);
      } catch (error) {
        console.error("Could not load dashboard data:", error);
        const isDbDown = error.huddle503 || error.response?.status === 503;
        if (isDbDown) {
          setTimeout(() => setRefreshKey((k) => k + 1), 5000);
        }
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [isAdmin, refreshKey]);

  function resetGameForm() {
    setGameForm(emptyGameForm);
    setEditingGameId("");
    setAdminMessage("");
  }

  function updateGameForm(field, value) {
    setGameForm((current) => ({
      ...current,
      [field]: value,
      ...(field === "league"
        ? { awayTeam: "", homeTeam: "" }
        : {}),
    }));
  }

  function startEditingGame(game) {
    setEditingGameId(game._id);
    setGameForm({
      league: game.league,
      title: game.title,
      gameType: game.gameType,
      awayTeam: game.awayTeam?._id || "",
      homeTeam: game.homeTeam?._id || "",
      startsAt: toDateTimeInput(game.startsAt),
      status: game.status,
      stage: game.stage || "",
      venue: game.venue || "",
      broadcast: game.broadcast || "",
      summary: game.summary || "",
      storyline: game.storyline || "",
      imageUrl: game.imageUrl || "",
      priority: game.priority || 5,
      tags: game.tags?.join(", ") || "",
    });
    setAdminMessage("");
  }

  async function handleGameSubmit(event) {
    event.preventDefault();
    setSavingGame(true);
    setAdminMessage("");

    try {
      const payload = {
        ...gameForm,
        priority: Number(gameForm.priority),
      };

      if (editingGameId) {
        await api.put(`/games/${editingGameId}`, payload);
        setAdminMessage("Game updated on the slate.");
      } else {
        await api.post("/games", payload);
        setAdminMessage("Game added to the slate.");
      }

      resetGameForm();
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setAdminMessage(
        requestError?.response?.data?.message || "Game could not be saved.",
      );
    } finally {
      setSavingGame(false);
    }
  }

  async function handleDeleteGame(gameId) {
    setSavingGame(true);
    setAdminMessage("");

    try {
      await api.delete(`/games/${gameId}`);
      setAdminMessage("Game removed from the slate.");

      if (editingGameId === gameId) {
        resetGameForm();
      }

      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setAdminMessage(
        requestError?.response?.data?.message || "Game could not be removed.",
      );
    } finally {
      setSavingGame(false);
    }
  }

  const formTeams = useMemo(
    () => teams.filter((team) => team.league === gameForm.league),
    [gameForm.league, teams],
  );

  async function handleTeamSubmit(event) {
    event.preventDefault();
    setSavingTeam(true);
    setAdminMessage("");

    try {
      if (editingTeamId) {
        await api.put(`/teams/${editingTeamId}`, teamForm);
        setAdminMessage("Team updated in the directory.");
      } else {
        await api.post("/teams", teamForm);
        setAdminMessage("Team added to the directory.");
      }

      resetTeamForm();
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setAdminMessage(
        requestError?.response?.data?.message || "Team could not be saved.",
      );
    } finally {
      setSavingTeam(false);
    }
  }

  function startEditingTeam(team) {
    setEditingTeamId(team._id);
    setTeamForm({
      name: team.name,
      shortName: team.shortName,
      abbreviation: team.abbreviation,
      league: team.league,
      city: team.city,
      logoUrl: team.logoUrl || leagueLogos[team.league],
      primaryColor: team.primaryColor || "#101828",
      secondaryColor: team.secondaryColor || "#e5e7eb",
      conference: team.conference || "",
      division: team.division || "",
    });
    setAdminMessage("");
  }

  function resetTeamForm() {
    setTeamForm(emptyTeamForm)
    setEditingTeamId('')
    setAdminMessage('')
  }

  function updateTeamForm(field, value) {
    setTeamForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'league' ? { logoUrl: leagueLogos[value] || current.logoUrl } : {}),
    }))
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

  async function editFavorite() {
    if (!selectedFavorite) return;

    try {
      const { data } = await api.put(`/favorites/${selectedFavorite.id}`, {
        notes: favoriteForm.notes,
        priority: favoriteForm.priority,
      });

      setFavorites((current) =>
        current.map((favorite) =>
          favorite.id === selectedFavorite.id
            ? { ...favorite, ...data.favorite, team: selectedFavorite.team }
            : favorite
        )
      );
      setFavoriteModalOpen(false);
      setSelectedFavorite(null);
      setFavoriteCertainty(false);

      setFavoriteForm({
        notes: "",
        priority: 1,
      });
    } catch (error) {
      console.error(error);
    }
  }

  async function deleteFavorite() {
    if (!selectedFavorite) return;

    try {
      await api.delete(`/favorites/${selectedFavorite.id}`);

      setFavorites((current) =>
        current.filter((favorite) => favorite.id !== selectedFavorite.id)
      );
      setFavoriteModalOpen(false);
      setSelectedFavorite(null);
      setFavoriteCertainty(false);

      setFavoriteForm({
        notes: "",
        priority: 1,
      });
    } catch (error) {
      console.error(error);
    }
  }

  async function editWatchlist() {
    if (!selectedWatchlist) return;

    try {
      const { data } = await api.put(`/watchlist/${selectedWatchlist.id}`, {
        notes: watchlistForm.notes,
        status: watchlistForm.status,
      });

      setWatchlist((current) =>
        current.map((watchlist) =>
          watchlist.id === selectedWatchlist.id
            ? { ...watchlist, ...data.watchlist, game: selectedWatchlist.game }
            : watchlist,
        ),
      );
      setWatchlistModalOpen(false);
      setSelectedWatchlist(null);
      setWatchlistCertainty(false);

      setWatchlistForm({
        notes: "",
        status: "planned",
      });
    } catch (error) {
      console.error(error);
    }
  }

  async function deleteWatchlist() {
    if (!selectedWatchlist) return;

    try {
      await api.delete(`/watchlist/${selectedWatchlist.id}`);

      setWatchlist((current) =>
        current.filter((watchlist) => watchlist.id !== selectedWatchlist.id),
      );
      setWatchlistModalOpen(false);
      setSelectedWatchlist(null);
      setWatchlistCertainty(false);

      setWatchlistForm({
        notes: "",
        priority: "planned",
      });
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <>
      <PageHero eyebrow={eyebrow} title={title}>
        {user?.name
          ? `${user.name}, this is a board of your favorites, watchlist, and games played by your favorite teams.`
          : children}
      </PageHero>
      <section className="section-band section-light">
        <div className="container">
          {!isAdmin && (
            <>
              {loading && (
                <div className="empty-state">Loading your dashboard...</div>
              )}
              <div className="league-page-stats">
                <div>
                  <strong>{favorites.length}</strong>
                  <span>favorites</span>
                </div>
                <div>
                  <strong>{watchlist.length}</strong>
                  <span>games in watchlist</span>
                </div>
                <div>
                  <strong>{games.length}</strong>
                  <span>games on board</span>
                </div>
                <div>
                  <strong>{events.length}</strong>
                  <span>event lanes</span>
                </div>
              </div>
              <div className="dashboard-section-heading">
                <span className="eyebrow">Your Hub</span>
                <h2>Favorites and watchlist stay connected here.</h2>
              </div>
              <div className="dashboard-action-grid">
                <div
                  className="dashboard-action-card"
                  onClick={() => navigate("/favorites")}
                  role="button"
                  tabIndex={0}
                >
                  <span>Favorite Teams</span>
                  <strong>Manage saved teams</strong>
                  <p>Add, update notes, set priority, and remove teams.</p>
                </div>
                <div
                  className="dashboard-action-card"
                  onClick={() => navigate("/watchlist")}
                  role="button"
                  tabIndex={0}
                >
                  <span>Watchlist</span>
                  <strong>Manage games to watch</strong>
                  <p>Track matchup notes, viewing status, and game priority.</p>
                </div>
              </div>
              <div className="dashboard-section-heading">
                <span className="eyebrow">Event Lane</span>
                <h2>PGA and league-wide events</h2>
              </div>
              <div className="slider-row">
                {events.length === 0 ? (
                  <div className="empty-state" style={{ width: "100%" }}>
                    No featured events are on the board yet.
                  </div>
                ) : (
                  events.map((event) => (
                    <article
                      className="event-card"
                      key={event._id}
                      style={{ maxWidth: "360px", flexShrink: 0 }}
                    >
                      <MatchupMedia
                        className="event-card-media"
                        imageUrl={event.imageUrl}
                        league={event.league}
                        status={statusLabel(event.status)}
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
                    </article>
                  ))
                )}
              </div>
              <div className="dashboard-section-heading">
                <span className="eyebrow">Saved Teams</span>
                <h2>Favorites</h2>
              </div>
              <div className="slider-row">
                {favorites.length === 0 ? (
                  <div className="empty-state" style={{ width: "100%" }}>
                    No favorite teams yet.
                  </div>
                ) : (
                  favorites.map((fav) => (
                    <article
                      className="team-card"
                      key={fav.id}
                      style={{ minWidth: "320px", flexShrink: 0 }}
                    >
                      <div
                        className="team-card-stripe"
                        style={{
                          background: `linear-gradient(135deg, ${fav.team?.primaryColor}, ${fav.team?.secondaryColor})`,
                        }}
                      />
                      <div className="team-logo-lockup">
                        <img src={fav.team?.logoUrl} alt="" />
                        <span>{fav.team?.league}</span>
                      </div>
                      <button
                        className="team-favorite-ready"
                        type="button"
                        onClick={() => {
                          setSelectedFavorite(fav);
                          setFavoriteForm({
                            notes: fav.notes || "",
                            priority: fav.priority || 1,
                          });
                          setFavoriteModalOpen(true);
                        }}
                        aria-label={`Favorite ${fav.team?.name}`}
                      >
                        ⋮
                      </button>
                      <h2>{fav.team?.name}</h2>
                      <p>
                        {fav.team?.conference} {fav.team?.division}
                      </p>
                      <div className="team-card-footer">
                        <strong>{fav.team?.abbreviation}</strong>
                        <span>{fav.team?.city}</span>
                      </div>
                      <div className="team-card-footer">
                        <p>{fav.notes}</p>
                        <p>{priorityLabels[fav.priority] || "Following"}</p>
                      </div>
                    </article>
                  ))
                )}
                {favoriteModalOpen && (
                  <>
                    <div className="modal-overlay">
                      <div className="favorite-modal">
                        <h2>Edit Favorite</h2>

                        <p>{selectedFavorite?.team?.name}</p>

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
                            {Object.entries(priorityLabels).map(
                              ([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ),
                            )}
                          </select>
                        </label>

                        <div className="modal-actions">
                          <button
                            className="btn btn-huddle"
                            onClick={editFavorite}
                          >
                            Save Favorite
                          </button>
                          <button
                            className="btn btn-huddle"
                            onClick={() => setFavoriteCertainty(true)}
                          >
                            Delete Favorite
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
                  </>
                )}
                {favoriteCertainty && (
                  <div className="modal-overlay">
                    <div className="favorite-modal">
                      <h2>Are you sure you want to delete this favorite?</h2>
                      <div className="modal-actions">
                        <button
                          className="btn btn-huddle"
                          onClick={deleteFavorite}
                        >
                          Yes, Delete
                        </button>
                        <button
                          className="btn btn-outline-dark"
                          onClick={() => setFavoriteCertainty(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="dashboard-section-heading">
                <span className="eyebrow">Saved Games</span>
                <h2>Watchlist Games</h2>
              </div>
              <div className="slider-row">
                {watchlist.length === 0 ? (
                  <div className="empty-state" style={{ width: "100%" }}>
                    No games in the watchlist yet.
                  </div>
                ) : (
                  watchlist.map((watch) => (
                    <article
                      className="game-card"
                      key={watch.id}
                      style={{ maxWidth: "380px", flexShrink: 0 }}
                    >
                      <MatchupMedia
                        className="game-card-media"
                        imageUrl={watch.game?.imageUrl}
                        league={watch.game?.league}
                        status={statusLabel(watch.game?.status)}
                        title={
                          watch.game ? matchupTitle(watch.game) : "Loading..."
                        }
                        subtitle={watch.game?.stage}
                        awayTeam={watch.game?.awayTeam}
                        homeTeam={watch.game?.homeTeam}
                      />

                      <div className="matchup-row">
                        <div>
                          <img src={watch.game?.awayTeam?.logoUrl} alt="" />
                          <strong>{teamLabel(watch.game?.awayTeam)}</strong>
                          <span>{watch.game?.awayTeam?.shortName}</span>
                        </div>
                        <p>at</p>
                        <div>
                          <img src={watch.game?.homeTeam?.logoUrl} alt="" />
                          <strong>{teamLabel(watch.game?.homeTeam)}</strong>
                          <span>{watch.game?.homeTeam?.shortName}</span>
                        </div>
                      </div>

                      <div className="game-meta-grid">
                        <span>{formatGameTime(watch.game?.startsAt)}</span>
                        <span>{watch.game?.venue}</span>
                        <span>{watch.game?.broadcast}</span>
                      </div>

                      <p>{watch.game?.summary}</p>

                      <div className="game-actions">
                        <button
                          className="btn btn-huddle btn-sm"
                          type="button"
                          onClick={() => {
                            setSelectedWatchlist(watch);
                            setWatchlistModalOpen(true);
                          }}
                        >
                          Edit
                        </button>
                        <Link
                          className="btn btn-outline-dark btn-sm"
                          to={`/games/${watch.game?._id}`}
                        >
                          View Matchup
                        </Link>
                      </div>
                      <div
                        style={{
                          borderBottom: "1px solid black",
                          margin: "4px",
                        }}
                      ></div>
                      <p>{watch.notes}</p>
                      <p>Watchlist status: {watch.status}</p>
                    </article>
                  ))
                )}
                {watchlistModalOpen && (
                  <div className="modal-overlay">
                    <div className="favorite-modal">
                      <h2>Add to Watchlist</h2>

                      <p>{selectedWatchlist?.game?.title}</p>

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
                          onClick={editWatchlist}
                        >
                          Update in Watchlist
                        </button>
                        <button
                          className="btn btn-huddle"
                          onClick={() => setWatchlistCertainty(true)}
                        >
                          Remove from Watchlist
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
                {watchlistCertainty && (
                  <div className="modal-overlay">
                    <div className="favorite-modal">
                      <h2>
                        Are you sure you want to delete this from the watchlist?
                      </h2>
                      <div className="modal-actions">
                        <button
                          className="btn btn-huddle"
                          onClick={deleteWatchlist}
                        >
                          Yes, Delete
                        </button>
                        <button
                          className="btn btn-outline-dark"
                          onClick={() => setWatchlistCertainty(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="dashboard-section-heading">
                <span className="eyebrow">For You</span>
                <h2>Games Played by Favorite Teams</h2>
              </div>
              <div className="slider-row">
                {games.filter(
                  (game) =>
                    favorites.some(
                      (fav) => fav.team?._id === game.homeTeam?._id,
                    ) ||
                    favorites.some(
                      (fav) => fav.team?._id === game.awayTeam?._id,
                    ),
                ).length === 0 ? (
                  <div className="empty-state" style={{ width: "100%" }}>
                    No games being played by any of your favorite teams.
                  </div>
                ) : (
                  games
                    .filter(
                      (game) =>
                        favorites.some(
                          (fav) => fav.team?._id === game.homeTeam?._id,
                        ) ||
                        favorites.some(
                          (fav) => fav.team?._id === game.awayTeam?._id,
                        ),
                    )
                    .map((game) => (
                      <article
                        className="game-card"
                        key={game._id}
                        style={{ maxWidth: "380px", flexShrink: 0 }}
                      >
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

                        <p>{game.summary}</p>

                        <div className="game-actions">
                          <Link
                            className="btn btn-outline-dark btn-sm"
                            to={`/games/${game._id}`}
                          >
                            View Matchup
                          </Link>
                        </div>
                      </article>
                    ))
                )}
              </div>
            </>
          )}
          {isAdmin && (
            <>
              {loading && (
                <div className="empty-state">Loading your dashboard...</div>
              )}
              <div className="league-page-stats">
                <div>
                  <strong>{games.length}</strong>
                  <span>games</span>
                </div>
                <div>
                  <strong>{teams.length}</strong>
                  <span>teams</span>
                </div>
                <div>
                  <strong>{users.length}</strong>
                  <span>users</span>
                </div>
              </div>
              <h2 style={{ margin: "8px" }}>Games</h2>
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
              <div className="slider-row">
                {games.length === 0 && (
                  <div className="empty-state" style={{ width: "100%" }}>No games yet</div>
                )}
                {games.map((game) => (
                  <article
                    className="game-card"
                    key={game._id}
                    style={{ maxWidth: "380px", flexShrink: 0 }}
                  >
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

                    <p>{game.summary}</p>

                    <div className="game-actions">
                      <Link
                        className="btn btn-outline-dark btn-sm"
                        to={`/games/${game._id}`}
                      >
                        View Matchup
                      </Link>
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
                    </div>
                  </article>
                ))}
              </div>
              <h2 style={{ margin: "8px" }}>Teams</h2>
              <section className="admin-crud-panel team-manager-panel">
                <div className="admin-crud-copy">
                  <span className="eyebrow">Admin Team Manager</span>
                  <h2>{editingTeamId ? "Update this team" : "Add a team"}</h2>
                  <p>
                    Manage the team directory that favorites, games, and
                    dashboards reference.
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
              <div className="slider-row">
                {teams.map((team) => (
                  <article
                    className="team-card"
                    key={team._id}
                    style={{ minWidth: "320px" }}
                  >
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
                    <h2>{team.name}</h2>
                    <p>
                      {team.conference} {team.division}
                    </p>
                    <div className="team-card-footer">
                      <strong>{team.abbreviation}</strong>
                      <span>{team.city}</span>
                    </div>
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
                  </article>
                ))}

                {teams.length === 0 && (
                  <div className="empty-state">No teams yet</div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}

export default DashboardPage;
