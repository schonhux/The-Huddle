import { matchupImageFilename, matchupImageFor } from '../utils/matchupImages'

function TeamLogoLockup({ team, fallbackLabel }) {
  const label = team?.abbreviation || fallbackLabel || 'TBD'
  const name = team?.shortName || team?.name || 'Team TBD'

  return (
    <div
      className="matchup-team-lockup"
      style={{
        '--team-primary': team?.primaryColor || '#123a7a',
        '--team-secondary': team?.secondaryColor || '#e40046',
      }}
    >
      <span className="matchup-logo-shell">
        {team?.logoUrl ? <img src={team.logoUrl} alt="" /> : <strong>{label}</strong>}
      </span>
      <strong>{label}</strong>
      <small>{name}</small>
    </div>
  )
}

function MatchupMedia({ imageUrl, league, status, title, subtitle, awayTeam, homeTeam, className = '' }) {
  const imageSrc = matchupImageFor(imageUrl, title, league)
  const filename = matchupImageFilename(imageUrl)
  const hasTeamBoard = Boolean(awayTeam || homeTeam)

  return (
    <div className={`matchup-media ${hasTeamBoard || imageSrc ? '' : 'matchup-media-fallback'} ${hasTeamBoard ? 'matchup-media-team-board' : ''} ${className}`}>
      {hasTeamBoard ? (
        <div className="matchup-logo-board">
          <TeamLogoLockup team={awayTeam} fallbackLabel="AWAY" />
          <div className="matchup-versus-mark">AT</div>
          <TeamLogoLockup team={homeTeam} fallbackLabel="HOME" />
        </div>
      ) : imageSrc ? (
        <img src={imageSrc} alt={title ? `${title} matchup` : 'Matchup'} />
      ) : (
        <div className="matchup-fallback-board">
          <span>{league || 'THE HUDDLE'}</span>
          <strong>{title || 'Matchup image slot'}</strong>
          {filename && <small>{filename}</small>}
        </div>
      )}

      <div className="matchup-media-overlay">
        <div>
          {league && <span>{league}</span>}
          {status && <span>{status}</span>}
        </div>
        {title && <strong>{title}</strong>}
        {subtitle && <small>{subtitle}</small>}
      </div>
    </div>
  )
}

export default MatchupMedia
