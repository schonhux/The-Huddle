import { useMemo } from 'react'

/* ── league-specific labels ── */
const leagueLabels = {
  NBA: {
    title: 'NBA Playoff Bracket',
    subtitle: '2026 Conference Semifinals',
    west: 'Western Conference',
    east: 'Eastern Conference',
    rounds: ['First Round', 'Conference Semifinals', 'Conference Finals'],
    final: 'NBA Finals',
  },
  NHL: {
    title: 'NHL Playoff Bracket',
    subtitle: '2026 Second Round',
    west: 'Western Conference',
    east: 'Eastern Conference',
    rounds: ['First Round', 'Second Round', 'Conference Finals'],
    final: 'Stanley Cup Final',
  },
}

/* ── bracket data (NBA + NHL) ── */
const bracketData = {
  NBA: {
    west: [
      [
        { topSeed: '1', topTeam: 'Thunder', bottomSeed: '8', bottomTeam: 'Suns', status: 'OKC wins 4-0', note: 'Closed' },
        { topSeed: '4', topTeam: 'Lakers', bottomSeed: '5', bottomTeam: 'Rockets', status: 'LAL wins 4-2', note: 'Closed' },
        { topSeed: '6', topTeam: 'Timberwolves', bottomSeed: '3', bottomTeam: 'Nuggets', status: 'MIN wins 4-2', note: 'Closed' },
        { topSeed: '2', topTeam: 'Spurs', bottomSeed: '7', bottomTeam: 'Trail Blazers', status: 'SA wins 4-1', note: 'Closed' },
      ],
      [
        { topSeed: '1', topTeam: 'Thunder', bottomSeed: '4', bottomTeam: 'Lakers', status: 'OKC wins 4-0', note: 'OKC advances' },
        { topSeed: '6', topTeam: 'Timberwolves', bottomSeed: '2', bottomTeam: 'Spurs', status: 'Series tied 2-2', note: 'Game 5 · May 12' },
      ],
      [
        { topSeed: '1', topTeam: 'Thunder', bottomSeed: '', bottomTeam: 'MIN/SAS', status: 'Awaiting winner', note: 'TBD' },
      ],
    ],
    east: [
      [
        { topSeed: '1', topTeam: 'Pistons', bottomSeed: '8', bottomTeam: 'Magic', status: 'DET wins 4-3', note: 'Closed' },
        { topSeed: '4', topTeam: 'Cavaliers', bottomSeed: '5', bottomTeam: 'Raptors', status: 'CLE wins 4-3', note: 'Closed' },
        { topSeed: '3', topTeam: 'Knicks', bottomSeed: '6', bottomTeam: 'Hawks', status: 'NY wins 4-2', note: 'Closed' },
        { topSeed: '2', topTeam: 'Celtics', bottomSeed: '7', bottomTeam: '76ers', status: 'PHI wins 4-3', note: 'Closed' },
      ],
      [
        { topSeed: '1', topTeam: 'Pistons', bottomSeed: '4', bottomTeam: 'Cavaliers', status: 'Series tied 2-2', note: 'Game 5 · May 12' },
        { topSeed: '3', topTeam: 'Knicks', bottomSeed: '7', bottomTeam: '76ers', status: 'NY wins 4-0', note: 'New York advances' },
      ],
      [
        { topSeed: '3', topTeam: 'Knicks', bottomSeed: '', bottomTeam: 'DET/CLE', status: 'Matchup pending', note: 'TBD' },
      ],
    ],
    final: { topTeam: 'West Champion', bottomTeam: 'East Champion', status: 'Finals matchup TBD', note: 'After conference finals' },
  },
  NHL: {
    west: [
      [
        { topSeed: '2', topTeam: 'Avalanche', bottomSeed: '7', bottomTeam: 'Blues', status: 'COL wins 4-2', note: 'Closed' },
        { topSeed: '3', topTeam: 'Wild', bottomSeed: '6', bottomTeam: 'Stars', status: 'MIN wins 4-3', note: 'Closed' },
        { topSeed: '1', topTeam: 'Golden Knights', bottomSeed: '8', bottomTeam: 'Sharks', status: 'VGK wins 4-1', note: 'Closed' },
        { topSeed: '4', topTeam: 'Ducks', bottomSeed: '5', bottomTeam: 'Kings', status: 'ANA wins 4-2', note: 'Closed' },
      ],
      [
        { topSeed: '2', topTeam: 'Avalanche', bottomSeed: '3', bottomTeam: 'Wild', status: 'Series tied 2-2', note: 'Game 5 · Tonight' },
        { topSeed: '1', topTeam: 'Golden Knights', bottomSeed: '4', bottomTeam: 'Ducks', status: 'VGK leads 2-1', note: 'Game 4' },
      ],
      [
        { topSeed: '', topTeam: 'COL/MIN', bottomSeed: '', bottomTeam: 'VGK/ANA', status: 'Awaiting winners', note: 'TBD' },
      ],
    ],
    east: [
      [
        { topSeed: '2', topTeam: 'Canadiens', bottomSeed: '7', bottomTeam: 'Senators', status: 'MTL wins 4-2', note: 'Closed' },
        { topSeed: '3', topTeam: 'Sabres', bottomSeed: '6', bottomTeam: 'Maple Leafs', status: 'BUF wins 4-3', note: 'Closed' },
        { topSeed: '1', topTeam: 'Hurricanes', bottomSeed: '8', bottomTeam: 'Devils', status: 'CAR wins 4-1', note: 'Closed' },
        { topSeed: '5', topTeam: 'Flyers', bottomSeed: '4', bottomTeam: 'Rangers', status: 'PHI wins 4-2', note: 'Closed' },
      ],
      [
        { topSeed: '2', topTeam: 'Canadiens', bottomSeed: '3', bottomTeam: 'Sabres', status: 'MTL leads 3-1', note: 'Elimination watch' },
        { topSeed: '1', topTeam: 'Hurricanes', bottomSeed: '5', bottomTeam: 'Flyers', status: 'Game 5', note: 'Philly home ice' },
      ],
      [
        { topSeed: '', topTeam: 'MTL/BUF', bottomSeed: '', bottomTeam: 'CAR/PHI', status: 'Awaiting winners', note: 'TBD' },
      ],
    ],
    final: { topTeam: 'West Champion', bottomTeam: 'East Champion', status: 'Final matchup TBD', note: 'After conference finals' },
  },
}

const logoMap = {
  Thunder: 'nba/okc', Suns: 'nba/phx', Lakers: 'nba/lal', Rockets: 'nba/hou',
  Timberwolves: 'nba/min', Nuggets: 'nba/den', Spurs: 'nba/sa', 'Trail Blazers': 'nba/por',
  Pistons: 'nba/det', Magic: 'nba/orl', Cavaliers: 'nba/cle', Raptors: 'nba/tor',
  Knicks: 'nba/ny', Hawks: 'nba/atl', Celtics: 'nba/bos', '76ers': 'nba/phi',
  Avalanche: 'nhl/col', Blues: 'nhl/stl', Wild: 'nhl/min', Stars: 'nhl/dal',
  'Golden Knights': 'nhl/vgk', Sharks: 'nhl/sj', Ducks: 'nhl/ana', Kings: 'nhl/la',
  Canadiens: 'nhl/mtl', Senators: 'nhl/ott', Sabres: 'nhl/buf', 'Maple Leafs': 'nhl/tor',
  Hurricanes: 'nhl/car', Devils: 'nhl/nj', Flyers: 'nhl/phi', Rangers: 'nhl/nyr',
}

function logoUrl(team) {
  const path = logoMap[team]
  if (!path) return ''
  const [league, abbr] = path.split('/')
  return `https://a.espncdn.com/i/teamlogos/${league}/500/${abbr}.png`
}

function winnerSide(item) {
  const s = item.status.toLowerCase()
  if (!s.includes('wins') && !s.includes('advances')) return ''
  const top = item.topTeam.toLowerCase().split(' ')[0]
  const bot = item.bottomTeam.toLowerCase().split(' ')[0]
  if (s.includes(top)) return 'top'
  if (s.includes(bot)) return 'bottom'
  return ''
}

function isLive(item) {
  const s = item.status.toLowerCase()
  return s.includes('tied') || s.includes('leads') || s.includes('game')
}

/* ── sub-components ── */

function TeamRow({ seed, team, winner }) {
  const logo = logoUrl(team)
  return (
    <div className={`pb-team ${winner ? 'pb-team-winner' : ''}`}>
      <span className="pb-seed">{seed || '-'}</span>
      {logo
        ? <img className="pb-logo" src={logo} alt="" />
        : <span className="pb-logo-placeholder" />}
      <span className="pb-name">{team}</span>
    </div>
  )
}

function MatchupCard({ item, isFinal }) {
  const w = winnerSide(item)
  const live = isLive(item)
  return (
    <div className={`pb-card ${live ? 'pb-card-live' : ''} ${isFinal ? 'pb-card-final' : ''}`}>
      <div className="pb-card-status">
        <small>{item.status}</small>
      </div>
      <TeamRow seed={isFinal ? 'W' : item.topSeed} team={item.topTeam} winner={w === 'top'} />
      <TeamRow seed={isFinal ? 'E' : item.bottomSeed} team={item.bottomTeam} winner={w === 'bottom'} />
      <div className="pb-card-note">{item.note}</div>
    </div>
  )
}

function RoundColumn({ items, roundIndex }) {
  return (
    <div className="pb-round" data-round={roundIndex}>
      <div className="pb-round-cards">
        {items.map((item, i) => (
          <MatchupCard key={`${item.topTeam}-${item.bottomTeam}-${i}`} item={item} />
        ))}
      </div>
    </div>
  )
}

/* ── main exports ── */

export function PlayoffBracketPreview({ league, onOpen }) {
  const labels = leagueLabels[league]
  const data = bracketData[league]
  if (!labels || !data) return null

  const westActive = data.west[1] || []
  const eastActive = data.east[1] || []

  return (
    <section className="pb-preview">
      <div className="pb-preview-copy">
        <span className="eyebrow">{labels.title}</span>
        <h2>{labels.subtitle}</h2>
        <p>Series stakes at a glance before opening a matchup card.</p>
        <button className="btn btn-huddle btn-sm" type="button" onClick={onOpen}>
          View Full Bracket
        </button>
      </div>
      <div className="pb-preview-grid">
        <div className="pb-preview-conf">
          <span>{labels.west}</span>
          {westActive.slice(0, 2).map((item, i) => (
            <div className="pb-preview-item" key={i}>
              <small>{item.status}</small>
              <strong>{item.topTeam} vs {item.bottomTeam}</strong>
              <p>{item.note}</p>
            </div>
          ))}
        </div>
        <div className="pb-preview-conf">
          <span>{labels.east}</span>
          {eastActive.slice(0, 2).map((item, i) => (
            <div className="pb-preview-item" key={i}>
              <small>{item.status}</small>
              <strong>{item.topTeam} vs {item.bottomTeam}</strong>
              <p>{item.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function PlayoffBracketModal({ league, onClose }) {
  const labels = leagueLabels[league]
  const data = bracketData[league]
  if (!labels || !data) return null

  const roundLabels = useMemo(() => {
    const r = labels.rounds
    return [r[0], r[1], r[2], labels.final, r[2], r[1], r[0]]
  }, [labels])

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="pb-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`${league} playoff bracket`}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="pb-close" type="button" onClick={onClose} aria-label="Close bracket">&times;</button>

        {/* header */}
        <div className="pb-header">
          <h2>{labels.title}</h2>
          <p>{labels.subtitle}</p>
        </div>

        {/* round labels row */}
        <div className="pb-round-labels">
          {roundLabels.map((label, i) => (
            <span key={`${label}-${i}`} className={i === 3 ? 'pb-finals-label' : ''}>{label}</span>
          ))}
        </div>

        {/* conference labels */}
        <div className="pb-conf-labels">
          <span>{labels.west}</span>
          <span />
          <span>{labels.east}</span>
        </div>

        {/* the 7-column bracket grid */}
        <div className="pb-grid">
          {/* west columns 1-3 */}
          {data.west.map((roundItems, ri) => (
            <RoundColumn key={`w${ri}`} items={roundItems} roundIndex={ri} />
          ))}

          {/* center finals column */}
          <div className="pb-finals-col">
            <MatchupCard item={data.final} isFinal />
          </div>

          {/* east columns 5-7 (reversed: conf final, semis, first round) */}
          {[...data.east].reverse().map((roundItems, ri) => (
            <RoundColumn key={`e${ri}`} items={roundItems} roundIndex={2 - ri} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default PlayoffBracketModal
