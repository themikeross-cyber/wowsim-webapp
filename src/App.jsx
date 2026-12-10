import { useEffect, useState } from 'react'

const previewLength = 300
const dontKnow = "I don't know"

function isDontKnow(answer) {
  return String(answer ?? '').trim().replace(/\.+$/, '') === dontKnow
}

function documentName(source) {
  const name = String(source ?? '').split(/[/\\]/).pop()
  return name || 'unknown'
}

function SearchResult({ result }) {
  const [expanded, setExpanded] = useState(false)
  const text = result.content ?? ''
  const truncated = text.length > previewLength
  const visible = expanded || !truncated ? text : `${text.slice(0, previewLength)}…`
  const document = result.document || documentName(result.source)
  const section = result.section ?? ''

  return (
    <article>
      <p>
        {document}
        {section ? ` - ${section}` : ''}
      </p>
      <p>{Number(result.similarity).toFixed(3)}</p>
      <p>{visible}</p>
      {truncated && (
        <button type="button" onClick={() => setExpanded((open) => !open)}>
          {expanded ? 'show less' : 'show more'}
        </button>
      )}
    </article>
  )
}

function AskAnswer({ answer }) {
  const unknown = isDontKnow(answer.answer)
  const source = answer.source

  return (
    <article>
      <p>{answer.answer}</p>
      {unknown ? (
        <p>The guides don't cover this.</p>
      ) : (
        source && (
          <p>
            {source.document}
            {source.section ? ` - ${source.section}` : ''}
          </p>
        )
      )}
    </article>
  )
}

function App() {
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState(null)
  const [askQuery, setAskQuery] = useState('')
  const [game, setGame] = useState('forever')
  const [asking, setAsking] = useState(false)
  const [askError, setAskError] = useState('')
  const [answer, setAnswer] = useState(null)

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/health`)
      .then((res) => {
        if (!res.ok) throw new Error('unhealthy')
        return res.json()
      })
      .then((data) => {
        setStatus(`API: ${data.status} / DB: ${data.db}`)
      })
      .catch(() => {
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

  return (
    <>
      <header>
        <h1>WowSim</h1>
      </header>
      <main>
        <p>{status}</p>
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
      </main>
    </>
  )
}

export default App
