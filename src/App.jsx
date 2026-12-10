import { useEffect, useState } from 'react'
import CharacterSheet from './CharacterSheet.jsx'
import { sampleCharacter } from './sampleCharacter.js'

const dontKnow = "I don't know"

function isDontKnow(answer) {
  return String(answer ?? '').trim().replace(/\.+$/, '') === dontKnow
}

function documentName(source) {
  const name = String(source ?? '').split(/[/\\]/).pop()
  return name || 'unknown'
}

function ShowSources({ content, similarity }) {
  const [open, setOpen] = useState(false)
  const text = content ?? ''
  const score = Number(similarity)
  const hasScore = Number.isFinite(score)

  return (
    <div className="sources">
      <button
        type="button"
        className="sources-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? 'Hide sources' : 'Show sources'}
      </button>
      {open && (
        <div className="sources-body">
          {hasScore && <p className="similarity">Match: {score.toFixed(3)}</p>}
          {text && <p>{text}</p>}
        </div>
      )}
    </div>
  )
}

function SearchResult({ result }) {
  const document = result.document || documentName(result.source)
  const section = result.section ?? ''

  return (
    <article className="result-card">
      <p className="result-title">
        {document}
        {section ? ` - ${section}` : ''}
      </p>
      <ShowSources content={result.content} similarity={result.similarity} />
    </article>
  )
}

function AskAnswer({ answer }) {
  const unknown = isDontKnow(answer.answer)
  const source = answer.source
  const document = source?.document || ''
  const section = source?.section ?? ''

  return (
    <article className="ask-answer">
      <p>{answer.answer}</p>
      {unknown ? (
        <p className="source-line">The guides don't cover this.</p>
      ) : (
        source && (
          <p className="source-line">
            Source: {document}
            {section ? ` - ${section}` : ''}
          </p>
        )
      )}
    </article>
  )
}

function App() {
  const [status, setStatus] = useState('Checking API…')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState(null)
  const [askQuery, setAskQuery] = useState('')
  const [game, setGame] = useState('forever')
  const [asking, setAsking] = useState(false)
  const [askError, setAskError] = useState('')
  const [answer, setAnswer] = useState(null)
  const [guideOpen, setGuideOpen] = useState(true)
  const [healthy, setHealthy] = useState(false)
  const [region, setRegion] = useState('US')
  const [realm, setRealm] = useState('')
  const [characterName, setCharacterName] = useState('')

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/health`)
      .then((res) => {
        if (!res.ok) throw new Error('unhealthy')
        return res.json()
      })
      .then((data) => {
        setHealthy(data.status === 'ok' && data.db === 'ok')
        setStatus(`API: ${data.status} / DB: ${data.db}`)
      })
      .catch(() => {
        setHealthy(false)
        setStatus('API unreachable')
      })
  }, [])

  async function onSearch(event) {
    event.preventDefault()
    const question = query.trim()
    if (!question || searching) return

    setSearching(true)
    setError('')
    setResults(null)

    try {
      const params = new URLSearchParams({ q: question, game })
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/search?${params}`,
      )
      const data = await res.json().catch(() => null)

      if (res.status === 400) {
        setError(data?.error || 'Search failed, try again')
        return
      }

      if (!res.ok || !Array.isArray(data?.results)) {
        setError('Search failed, try again')
        return
      }

      setResults(data.results.slice(0, 3))
    } catch {
      setError('Search failed, try again')
    } finally {
      setSearching(false)
    }
  }

  async function onAsk(event) {
    event.preventDefault()
    const question = askQuery.trim()
    if (!question || asking) return

    setAsking(true)
    setAskError('')
    setAnswer(null)

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, game }),
      })
      const data = await res.json().catch(() => null)

      if (res.status === 400) {
        setAskError(data?.error || 'Ask failed, try again')
        return
      }

      if (!res.ok || typeof data?.answer !== 'string') {
        setAskError('Ask failed, try again')
        return
      }

      setAnswer({
        answer: data.answer,
        source: data.source ?? null,
      })
    } catch {
      setAskError('Ask failed, try again')
    } finally {
      setAsking(false)
    }
  }

  function onCharacterSearch(event) {
    event.preventDefault()
  }

  return (
    <>
      <header>
        <h1>WowSim</h1>
        <form className="armory-search" onSubmit={onCharacterSearch}>
          <select
            aria-label="Region"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
          >
            <option value="US">US</option>
            <option value="EU">EU</option>
          </select>
          <input
            type="text"
            aria-label="Realm"
            placeholder="Realm"
            value={realm}
            onChange={(event) => setRealm(event.target.value)}
          />
          <input
            type="text"
            aria-label="Character name"
            placeholder="Character name"
            value={characterName}
            onChange={(event) => setCharacterName(event.target.value)}
          />
          <button type="submit">Search</button>
        </form>
        <span
          className={healthy ? 'status-dot is-ok' : 'status-dot'}
          title={status}
          role="img"
          aria-label={status}
        />
      </header>
      <main>
        <div className="layout">
          <CharacterSheet character={sampleCharacter} />
          <section className="guide" aria-label="Gear Guide">
            <button
              type="button"
              className="guide-toggle"
              aria-expanded={guideOpen}
              aria-controls="gear-guide"
              onClick={() => setGuideOpen((open) => !open)}
            >
              <span>Gear Guide</span>
              <span>{guideOpen ? 'Collapse' : 'Expand'}</span>
            </button>
            {guideOpen && (
              <div id="gear-guide">
                <form onSubmit={onSearch}>
                  <input
                    type="text"
                    value={query}
                    aria-label="Question"
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  <button type="submit" disabled={searching}>
                    Search
                  </button>
                </form>
                {searching && <p>Searching…</p>}
                {error && <p>{error}</p>}
                {results?.length === 0 && <p>No results</p>}
                {results?.map((result, index) => (
                  <SearchResult
                    key={`${result.source}-${result.section ?? ''}-${index}`}
                    result={result}
                  />
                ))}
                <form onSubmit={onAsk}>
                  <input
                    type="text"
                    value={askQuery}
                    aria-label="Ask"
                    onChange={(event) => setAskQuery(event.target.value)}
                  />
                  <div className="toggle" role="group" aria-label="Game">
                    <button
                      type="button"
                      aria-pressed={game === 'forever'}
                      onClick={() => setGame('forever')}
                    >
                      Forever
                    </button>
                    <button
                      type="button"
                      aria-pressed={game === 'midnight'}
                      onClick={() => setGame('midnight')}
                    >
                      Midnight
                    </button>
                  </div>
                  <button type="submit" disabled={asking}>
                    Ask
                  </button>
                </form>
                {asking && <p>Asking…</p>}
                {askError && <p>{askError}</p>}
                {answer && <AskAnswer answer={answer} />}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  )
}

export default App
