import { useEffect, useState } from 'react'

const previewLength = 300

function SearchResult({ result }) {
  const [expanded, setExpanded] = useState(false)
  const text = result.content ?? ''
  const truncated = text.length > previewLength
  const visible = expanded || !truncated ? text : `${text.slice(0, previewLength)}…`

  return (
    <article>
      <p>{result.source}</p>
      <p>Chunk {result.chunkIndex}</p>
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

function App() {
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState(null)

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
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/search?q=${encodeURIComponent(question)}`,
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

  return (
    <>
      <h1>WowSim</h1>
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
      {results?.map((result) => (
        <SearchResult
          key={`${result.source}-${result.chunkIndex}`}
          result={result}
        />
      ))}
    </>
  )
}

export default App
