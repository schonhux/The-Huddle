import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import api from '../api/client'

const leagueCards = [
  { label: 'NBA', logo: '/assets/leagues/nba-logo.jpg', detail: 'Playoffs', tone: 'crimson' },
  { label: 'MLB', logo: '/assets/leagues/mlb-logo.jpg', detail: 'Tonight', tone: 'blue' },
  { label: 'NHL', logo: '/assets/leagues/nhl-logo.jpg', detail: 'Cup chase', tone: 'violet' },
  { label: 'NFL', logo: '/assets/leagues/nfl-logo.jpg', detail: 'Offseason', tone: 'navy' },
  { label: 'PGA', logo: '/assets/leagues/pga-logo.svg', detail: 'Weekend', tone: 'green' },
]

const slatePreview = [
  { league: 'NBA', logo: '/assets/leagues/nba-logo.jpg', matchup: 'CLE at DET', detail: 'Game 5 · Tonight' },
  { league: 'NHL', logo: '/assets/leagues/nhl-logo.jpg', matchup: 'COL at MIN', detail: 'Game 5 · Tonight' },
  { league: 'PGA', logo: '/assets/leagues/pga-logo.svg', matchup: 'PGA Championship', detail: 'Round 2' },
]

const headlineStack = [
  { tag: 'Playoffs', title: 'NBA and NHL second-round series resume tonight.' },
  { tag: 'Major week', title: 'PGA Championship at Aronimink — Round 2 coverage live.' },
  { tag: 'Baseball', title: 'Full MLB slate tonight with rivalry matchups on the board.' },
]

function formatShortTime(value) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function Home() {
  const [overview, setOverview] = useState({ games: [], events: [], leagues: [], teamsCount: 0 })

  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let ignore = false

    async function loadOverview() {
      try {
        const { data } = await api.get('/overview')

        if (!ignore) {
          setOverview(data)
        }
      } catch (err) {
        if (!ignore) {
          setOverview({ games: [], events: [], leagues: ['NBA', 'MLB', 'NHL', 'NFL', 'PGA'], teamsCount: 0 })
          const isDbDown = err.huddle503 || err.response?.status === 503
          if (isDbDown) {
            setTimeout(() => { if (!ignore) setRetryKey((k) => k + 1) }, 5000)
          }
        }
      }
    }

    loadOverview()

    return () => {
      ignore = true
    }
  }, [retryKey])

  const topGames = useMemo(() => overview.games?.slice(0, 3) || [], [overview.games])
  const topEvent = overview.events?.[0]

  return (
    <>
      <PageHero
        eyebrow="The Huddle"
        title="Scores, slates, teams. All in one huddle."
        action={<Link className="btn btn-huddle btn-lg" to="/games">Open the Slate</Link>}
      >
        A sharper sports board for playoff nights, baseball slates, golf weekends, and the teams you actually care about.
      </PageHero>

      <section className="huddle-command-center">
        <div className="container command-grid">
          <div className="command-copy">
            <span className="eyebrow">Tonight's Huddle</span>
            <h2>Your sports board is already live.</h2>
          </div>
          <div className="command-stat">
            <strong>{overview.games?.length || 0}</strong>
            <span>games loaded</span>
          </div>
          <div className="command-stat">
            <strong>{overview.teamsCount || 0}</strong>
            <span>teams ready</span>
          </div>
          <div className="command-stat">
            <strong>{overview.leagues?.length || 5}</strong>
            <span>leagues tracked</span>
          </div>
        </div>
      </section>

      <section className="scoreboard-strip">
        <div className="container scoreboard-grid">
          {(topGames.length ? topGames.map((game) => ({
            id: game._id,
            href: `/games/${game._id}`,
            league: game.league,
            logo: game.awayTeam?.logoUrl,
            matchup: `${game.awayTeam?.abbreviation || 'TBD'} at ${game.homeTeam?.abbreviation || 'TBD'}`,
            detail: formatShortTime(game.startsAt),
          })) : slatePreview.map((item) => ({ ...item, href: `/games?league=${item.league}` }))).map((item, index) => (
            <Link className="score-card" to={item.href} key={item.id || `${item.matchup}-${index}`}>
              <img src={item.logo} alt={`${item.league} logo`} />
              <div>
                <span>{item.league}</span>
                <strong>{item.matchup}</strong>
                <p>{item.detail}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section-band huddle-pulse-band">
        <div className="container pulse-grid">
          <Link className="pulse-card pulse-card-main" to={topGames[0]?._id ? `/games/${topGames[0]._id}` : '/games'}>
            <span>Next Up</span>
            <h2>{topGames[0]?.title || 'NBA Playoff Watch'}</h2>
            <p>{topGames[0]?.stage || 'The first matchup on the board gets the top slot.'}</p>
          </Link>
          <Link className="pulse-card" to="/games">
            <span>League Pulse</span>
            <h3>NBA and NHL playoffs active</h3>
            <p>MLB fills the nightly slate while PGA owns the weekend lane.</p>
          </Link>
          <Link className="pulse-card" to="/games?league=PGA">
            <span>Featured</span>
            <h3>{topEvent?.title || 'PGA Weekend Spotlight'}</h3>
            <p>{topEvent?.broadcast || 'Golf Channel / CBS'}</p>
          </Link>
        </div>
      </section>

      <section className="section-band section-dark">
        <div className="container">
          <div className="section-heading section-heading-light">
            <span className="eyebrow">League Board</span>
            <h2>Jump straight into the sport.</h2>
            <p>Fast lanes for the active slate, playoff watch, and offseason tracking.</p>
          </div>
          <div className="league-grid">
            {leagueCards.map((league) => (
              <Link className={`league-tile league-${league.tone}`} key={league.label} to={`/games?league=${league.label}`}>
                <img src={league.logo} alt={`${league.label} logo`} />
                <span>{league.label}</span>
                <p>{league.detail}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section-band section-light">
        <div className="container split-section sports-preview-section">
          <div className="section-heading">
            <span className="eyebrow">Top Reads</span>
            <h2>Quick hits before the first whistle.</h2>
            <p>
              Less noise, more signal: matchup cards, team lanes, and the sports your night is built around.
            </p>
          </div>
          <div className="home-dashboard-preview home-headline-board">
            <div className="preview-header">
              <span>Front Page</span>
              <strong>The Huddle</strong>
            </div>
            {headlineStack.map((item) => (
              <div className="headline-row" key={item.title}>
                <span>{item.tag}</span>
                <p>{item.title}</p>
              </div>
            ))}
            <div className="league-chip-row home-chip-row">
              <span>NBA</span>
              <span>MLB</span>
              <span>NHL</span>
              <span>NFL</span>
              <span>PGA</span>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default Home
