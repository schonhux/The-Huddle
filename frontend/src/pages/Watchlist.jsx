import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MatchupMedia from "../components/MatchupMedia";
import PageHero from "../components/PageHero";
import api from "../api/client";

function Watchlist({ eyebrow, title, children }) {
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedWatchlist, setSelectedWatchlist] = useState(null);
  const [certainty, setCertainty] = useState(false);
  const [watchlistModalOpen, setWatchlistModalOpen] = useState(false);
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

  function matchupTitle(game) {
    if (!game) return "Unknown matchup";
    return `${teamLabel(game.awayTeam)} at ${teamLabel(game.homeTeam)}`;
  }

  useEffect(() => {
    const fetchWatchlist = async () => {
      try {
        const { data } = await api.get("/watchlist");
        setWatchlist(data.watchlist || []);
      } catch (err) {
        console.error("Error fetching watchlist:", err);
        setError(
          "Could not load watchlist yet. Make sure the backend is running.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchWatchlist();
  }, []);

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
      setCertainty(false);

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
      setCertainty(false);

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
        {children}
      </PageHero>

      <section className="section-band section-light">
        <div className="container">
          {loading ? (
            <>
              <div className="fs-4 align-items-center justify-content-center d-flex flex-column text-center">
                <div
                  className="spinner-border text-primary"
                  style={{ width: 100, height: 100 }}
                  role="status"
                ></div>
                <div>
                  <p className="mt-4 mb-0">Loading watchlist...</p>
                </div>
              </div>
            </>
          ) : error ? (
            <div className="empty-state route-preview-card">
              <h1>Could not load your watchlist</h1>
              <p>{error}</p>
            </div>
          ) : watchlist.length === 0 ? (
            <div className="empty-state route-preview-card">
              <h1>Your watchlist is empty</h1>
              <p>
                If you are interested in watching any games, add it to the
                watchlist and they will appear here.
              </p>
            </div>
          ) : (
            <div className="slate-main">
              {watchlist.map((watch) => (
                <article className="game-card" key={watch.id}>
                  <MatchupMedia
                    className="game-card-media"
                    imageUrl={watch.game?.imageUrl}
                    league={watch.game?.league}
                    status={statusLabel(watch.game?.status)}
                    title={watch.game ? matchupTitle(watch.game) : "Loading..."}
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
                    style={{ borderBottom: "1px solid black", margin: "4px" }}
                  ></div>
                  <p>{watch.notes}</p>
                  <p>Watchlist status: {watch.status}</p>
                </article>
              ))}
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
                        onClick={() => setCertainty(true)}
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
              {certainty && (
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
                        onClick={() => setCertainty(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default Watchlist;
