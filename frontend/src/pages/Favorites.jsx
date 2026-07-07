import { useEffect, useState } from "react";
import PageHero from "../components/PageHero";
import api from "../api/client";

const priorityLabels = {
  1: "Top shelf",
  2: "Daily check",
  3: "Regular follow",
  4: "Casual follow",
  5: "Keep around",
};

function Favorites({ eyebrow, title, children, user }) {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [favoriteModalOpen, setFavoriteModalOpen] = useState(false);
  const [selectedFavorite, setSelectedFavorite] = useState(null);
  const [certainty, setCertainty] = useState(false);
  const [favoriteForm, setFavoriteForm] = useState({
    notes: "",
    priority: 1,
  });

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const { data } = await api.get("/favorites");
        setFavorites(data.favorites || []);
      } catch (err) {
        console.error("Error fetching favorites:", err);
        setError("Could not load favorites yet. Make sure the backend is running.");
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, []);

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
      setCertainty(false);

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
      setCertainty(false);

      setFavoriteForm({
        notes: "",
        priority: 1,
      });
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <>
      <PageHero eyebrow={eyebrow} title={title}>
        {user?.name
          ? `${user.name}, this is your quick board for the teams you actually care about.`
          : children}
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
                  <p className="mt-4 mb-0">Loading favorites...</p>
                </div>
              </div>
            </>
          ) : error ? (
            <div className="form-error">{error}</div>
          ) : favorites.length === 0 ? (
            <div className="empty-state route-preview-card">
              <h1>No favorites yet</h1>
              <p>Try favoriting some teams and they will appear here.</p>
            </div>
          ) : (
            <>
              <div className="team-directory">
                {favorites.map((fav) => (
                  <article className="team-card" key={fav.id}>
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
                ))}
              </div>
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
                          {Object.entries(priorityLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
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
                          onClick={() => setCertainty(true)}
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
              {certainty && (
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
                        onClick={() => setCertainty(false)}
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

export default Favorites;
