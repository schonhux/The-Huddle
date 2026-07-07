import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import api from '../api/client'

function AuthPage({ mode, user, onSession }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    if (user.role === "user") {
      return <Navigate to="/dashboard" replace />;
    } else if (user.role === "admin") {
      return <Navigate to="/admin" replace />;
    }
  }

  const isSignup = mode === "signup";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      email: formData.get("email"),
      password: formData.get("password"),
    };

    if (isSignup) {
      payload.name = formData.get("name");
      payload.adminCode = formData.get("adminCode");
    }

    try {
      const { data } = await api.post(
        isSignup ? "/auth/register" : "/auth/login",
        payload,
      );
      onSession(data);
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          "Something went wrong. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-screen">
      <div className="container auth-frame">
        <form className="auth-card" onSubmit={handleSubmit}>
          <div className="auth-title">
            <span>{isSignup ? "Create your account" : "Welcome back"}</span>
            <h1>{isSignup ? "Join The Huddle" : "Sign in to The Huddle"}</h1>
            <p>
              {isSignup
                ? "Track teams, follow games, and build your personalized sports hub."
                : "Jump back into your saved teams, watchlist, and game-night board."}
            </p>
          </div>

          {isSignup && (
            <label>
              Name
              <input name="name" required placeholder="Enter your name" />
            </label>
          )}

          <label>
            Email
            <input
              name="email"
              type="text"
              inputMode="email"
              required
              placeholder="Enter your email"
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength="6"
              placeholder="Enter your password"
            />
          </label>

          {isSignup && (
            <label>
              Admin code <span className="optional-label">optional</span>
              <input
                name="adminCode"
                placeholder="Leave blank unless you are setting up admin"
              />
            </label>
          )}

          {!isSignup && (
            <div className="auth-options">
              <label className="remember-row">
                <input type="checkbox" />
                Remember me
              </label>
              <span>Reset later</span>
            </div>
          )}

          {error && <div className="form-error">{error}</div>}

          <button
            className="btn btn-huddle auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? "Working..." : isSignup ? "Create Account" : "Sign In"}
          </button>

          <p className="auth-switch">
            {isSignup ? "Already have an account?" : "Need an account?"}{" "}
            <Link to={isSignup ? "/login" : "/signup"}>
              {isSignup ? "Sign in" : "Sign up free"}
            </Link>
          </p>
        </form>

        <aside
          className="auth-hero-panel"
          aria-label="The Huddle sports dashboard preview"
        >
          <div className="field-pattern" />
          <div className="hero-panel-copy">
            <span>Live Slate</span>
            <h2>Built for every game day.</h2>
            <p>
              Scores, teams, and schedules organized around what you care about.
            </p>
          </div>

          <div
            className="league-logo-strip"
            aria-label="Supported sports leagues"
          >
            <img src="/assets/leagues/nba-logo.jpg" alt="NBA" />
            <img src="/assets/leagues/nfl-logo.jpg" alt="NFL" />
            <img src="/assets/leagues/mlb-logo.jpg" alt="MLB" />
            <img src="/assets/leagues/nhl-logo.jpg" alt="NHL" />
            <img src="/assets/leagues/pga-logo.svg" alt="PGA" />
          </div>

          <div className="dashboard-preview">
            <div className="preview-header">
              <span>Tonight</span>
              <strong>Game Board</strong>
            </div>

            <div className="scoreboard-preview">
              <div>
                <span>NBA</span>
                <strong>BOS</strong>
              </div>
              <p>8:30 PM</p>
              <div>
                <span>Playoff</span>
                <strong>NYK</strong>
              </div>
            </div>

            <div className="matchup-card active-matchup">
              <img src="/assets/leagues/mlb-logo.jpg" alt="" />
              <div>
                <span>MLB</span>
                <strong>Yankees at Red Sox</strong>
              </div>
              <p>Fenway Park</p>
            </div>

            <div className="matchup-card">
              <img src="/assets/leagues/nhl-logo.jpg" alt="" />
              <div>
                <span>NHL</span>
                <strong>Playoff Watch</strong>
              </div>
              <p>Series tracker</p>
            </div>

            <div className="league-chip-row">
              <span>NBA</span>
              <span>MLB</span>
              <span>NHL</span>
              <span>NFL</span>
              <span>PGA</span>
            </div>
          </div>

          <div className="schedule-strip">
            <img src="/assets/leagues/pga-logo.svg" alt="" />
            <div>
              <span>Next Up</span>
              <strong>PGA Spotlight</strong>
            </div>
            <p>Featured event</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default AuthPage
