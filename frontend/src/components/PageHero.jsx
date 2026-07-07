function PageHero({ eyebrow, title, children, action }) {
  return (
    <header className="page-hero">
      <div className="container hero-grid">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{children}</p>
        </div>
        {action && <div className="hero-action">{action}</div>}
      </div>
    </header>
  )
}

export default PageHero
