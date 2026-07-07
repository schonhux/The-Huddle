import PageHero from '../components/PageHero'

function PlaceholderPage({ eyebrow, title, children }) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title}>
        {children}
      </PageHero>
      <section className="section-band section-light">
        <div className="container">
          <div className="empty-state route-preview-card">
            <div className="route-preview-logos">
              <img src="/assets/leagues/nba-logo.jpg" alt="NBA" />
              <img src="/assets/leagues/mlb-logo.jpg" alt="MLB" />
              <img src="/assets/leagues/nhl-logo.jpg" alt="NHL" />
              <img src="/assets/leagues/nfl-logo.jpg" alt="NFL" />
              <img src="/assets/leagues/pga-logo.svg" alt="PGA" />
            </div>
            <h2>This section is on the board.</h2>
            <p>Route is live, layout is set, and the next branch will wire in the sports data, forms, and database-backed actions.</p>
          </div>
        </div>
      </section>
    </>
  )
}

export default PlaceholderPage
