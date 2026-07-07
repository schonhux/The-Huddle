import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

const quickPrompts = [
  'What should I watch tonight?',
  'Best playoff matchup?',
  'What NBA games are on?',
  'Best angle on the board?',
]

function formatTime(value) {
  if (!value) return 'Time TBD'

  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function cleanAnswer(answer) {
  return String(answer || '')
    .replace(/^\s*[*•-]\s*/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function AIAssistantWidget({ user }) {
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const status = useMemo(() => {
    if (!result) return 'Slate ready'
    return result.aiEnabled ? 'Gemini live' : 'Slate engine'
  }, [result])

  const recommendedGames = result?.recommendedGames?.slice(0, 3) || []
  const marketAngles = result?.marketAngles?.slice(0, 2) || []

  async function askAssistant(event) {
    event?.preventDefault()
    const cleanQuestion = question.trim()

    if (!cleanQuestion) return

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const { data } = await api.post('/assistant/matchup', {
        question: cleanQuestion,
      })
      setResult(data)
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'The assistant could not reach the backend. Make sure the API is running.')
    } finally {
      setLoading(false)
    }
  }

  function handleQuickPrompt(prompt) {
    setQuestion(prompt)
    setResult(null)
    setError('')
  }

  return (
    <div className={`ai-widget ${open ? 'ai-widget-open' : ''}`}>
      {open && (
        <section className="ai-drawer" aria-label="The Huddle AI assistant">
          <div className="ai-drawer-top">
            <div>
              <span>Huddle AI</span>
              <h2>Ask the board</h2>
              <p>{user?.name ? `${user.name}'s slate — powered by your games, favorites, and watchlist.` : 'Matchup picks, slate reads, and game context.'}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close AI assistant">
              &times;
            </button>
          </div>

          <div className="ai-status-row">
            <strong>{status}</strong>
            <span>{result ? `${result.retrievedContext?.length || 0} games analyzed` : 'Games, teams, favorites'}</span>
          </div>

          <div className="ai-prompt-row">
            {quickPrompts.map((prompt) => (
              <button key={prompt} type="button" onClick={() => handleQuickPrompt(prompt)}>
                {prompt}
              </button>
            ))}
          </div>

          <form className="ai-chat-form" onSubmit={askAssistant}>
            <label>
              Your question
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask what to watch, who has the edge, or which game has the best story..."
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    askAssistant(event)
                  }
                }}
              />
            </label>
            <button type="submit" disabled={loading || !question.trim()}>
              {loading ? 'Reading the board...' : 'Ask Huddle AI'}
            </button>
          </form>

          {error && <div className="ai-error">{error}</div>}

          {loading && (
            <div className="ai-thinking">
              <span />
              <p>Checking the slate, your saved teams, and watchlist...</p>
            </div>
          )}

          {result && (
            <div className="ai-response-stack">
              <article className="ai-answer">
                <span>Answer</span>
                {cleanAnswer(result.answer).split('\n').map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
              </article>

              {recommendedGames.length > 0 && (
                <div className="ai-mini-board">
                  <span className="ai-mini-board-label">Top matchups</span>
                  {recommendedGames.map((game) => (
                    <article key={game.id}>
                      <div>
                        <span className={`league-badge league-badge-${game.league?.toLowerCase()}`}>{game.league}</span>
                        <strong className={`status-badge status-${game.status}`}>{game.status === 'scheduled' ? 'UPCOMING' : game.status?.toUpperCase()}</strong>
                        {game.savedTeamMatch && <span className="ai-fav-tag">Favorite</span>}
                      </div>
                      <h3>{game.matchup}</h3>
                      <p>{game.stage || game.summary}</p>
                      <small>{formatTime(game.startsAt)} · {game.broadcast || game.venue}</small>
                      {game.type === 'game' && (
                        <Link className="ai-game-link" to={`/games/${game.id}`} onClick={() => setOpen(false)}>
                          View matchup
                        </Link>
                      )}
                    </article>
                  ))}
                </div>
              )}

              {marketAngles.length > 0 && (
                <div className="ai-context-strip">
                  <span>Market angles</span>
                  {marketAngles.map((angle) => (
                    <div key={angle.id} className="ai-angle-row">
                      <strong>{angle.matchup}</strong>
                      <p>{angle.lean}</p>
                    </div>
                  ))}
                </div>
              )}

              {result.disclaimer && (
                <p className="ai-disclaimer">{result.disclaimer}</p>
              )}
            </div>
          )}
        </section>
      )}

      <button
        className="ai-launcher"
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Open Huddle AI assistant"
      >
        <span className="ai-launcher-orbit" />
        <span className="ai-launcher-mark">H</span>
        <span className="ai-launcher-spark" />
        <strong>Ask AI</strong>
      </button>
    </div>
  )
}

export default AIAssistantWidget
