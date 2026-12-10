import { useEffect, useRef, useState } from 'react'
import CharacterSheet from './CharacterSheet.jsx'
import { foreverSample, midnightSample } from './sampleCharacter.js'

const dontKnow = "I don't know"
const samples = { forever: foreverSample, midnight: midnightSample }
const foreverUnavailable =
  "Live Forever characters aren't available from Blizzard yet, showing a sample"
const loadFailed = "Couldn't load the live character, showing a sample"

function defaultCharacterQuery(game) {
  if (game === 'forever') return 'game=forever&region=us&name=xaryu-forever'
  return 'game=midnight&region=us&realm=thunderhorn&name=digikaz'
}

function isDontKnow(answer) {
  return String(answer ?? '').trim().replace(/\.+$/, '') === dontKnow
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

function WorldPicker({ closing, onChoose, onClosed }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const buttons = () => [...dialog.querySelectorAll('button')]
    buttons()[0]?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        return
      }

      if (event.key !== 'Tab') return

      const items = buttons()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    function onFocusIn(event) {
      if (!dialog.contains(event.target)) {
        buttons()[0]?.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('focusin', onFocusIn)
    }
  }, [])

  function onAnimationEnd(event) {
    if (event.target !== event.currentTarget || event.pseudoElement) return
    if (event.animationName === 'picker-out') onClosed()
  }

  return (
    <div
      ref={dialogRef}
      className={closing ? 'world-picker is-closing' : 'world-picker'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="choose-world-title"
      onAnimationEnd={onAnimationEnd}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) event.preventDefault()
      }}
    >
      <div className="world-panel">
        <div className="world-corners" aria-hidden="true" />
        <p className="world-kicker">WOWSIM</p>
        <h2 id="choose-world-title" className="world-title">
          Choose Your World
        </h2>
        <div className="world-divider" aria-hidden="true" />
        <div className="world-cards">
          <button
            type="button"
            className="world-card is-forever"
            onClick={() => onChoose('forever')}
          >
            <span className="world-card-title">Forever</span>
            <span className="world-card-copy">Classic progression, levels 1-60</span>
          </button>
          <button
            type="button"
            className="world-card is-midnight"
            onClick={() => onChoose('midnight')}
          >
            <span className="world-card-title">Midnight</span>
            <span className="world-card-copy">Retail, the current expansion</span>
          </button>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [status, setStatus] = useState('Checking API…')
  const [character, setCharacter] = useState(null)
  const [characterNote, setCharacterNote] = useState('')
  const [askQuery, setAskQuery] = useState('')
  const [game, setGame] = useState(null)
  const [pickerOpen, setPickerOpen] = useState(true)
  const [pickerClosing, setPickerClosing] = useState(false)
  const foreverSwitchRef = useRef(null)
  const midnightSwitchRef = useRef(null)
  const [asking, setAsking] = useState(false)
  const [askError, setAskError] = useState('')
  const [answer, setAnswer] = useState(null)
  const [healthy, setHealthy] = useState(false)
  const [region, setRegion] = useState('US')
  const [realm, setRealm] = useState('')
  const [characterName, setCharacterName] = useState('')

  useEffect(() => {
    if (game !== 'forever' && game !== 'midnight') {
      setCharacter(null)
      setCharacterNote('')
      return
    }

    const requested = game
    const controller = new AbortController()
    let ignore = false

    setCharacter(null)
    setCharacterNote('Loading character...')

    fetch(`${import.meta.env.VITE_API_URL}/api/character?${defaultCharacterQuery(requested)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (ignore) return
        if (res.status === 200) {
          const data = await res.json()
          if (ignore) return
          setCharacter(data)
          setCharacterNote('')
          return
        }
        setCharacter(samples[requested])
        setCharacterNote(
          requested === 'forever' && res.status === 501 ? foreverUnavailable : loadFailed,
        )
      })
      .catch((error) => {
        if (ignore || error?.name === 'AbortError') return
        setCharacter(samples[requested])
        setCharacterNote(loadFailed)
      })

    return () => {
      ignore = true
      controller.abort()
    }
  }, [game])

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

  function chooseGame(next) {
    if (pickerClosing || !pickerOpen) return
    setGame(next)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPickerOpen(false)
      return
    }
    setPickerClosing(true)
  }

  function onPickerClosed() {
    setPickerOpen(false)
  }

  const pickerWasOpen = useRef(pickerOpen)
  useEffect(() => {
    if (pickerWasOpen.current && !pickerOpen && game) {
      const target =
        game === 'midnight' ? midnightSwitchRef.current : foreverSwitchRef.current
      target?.focus()
    }
    pickerWasOpen.current = pickerOpen
  }, [pickerOpen, game])

  async function onAsk(event) {
    event.preventDefault()
    const question = askQuery.trim()
    if (!question || asking || !game) return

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
      {pickerOpen && (
        <WorldPicker
          closing={pickerClosing}
          onChoose={chooseGame}
          onClosed={onPickerClosed}
        />
      )}
      <div className="app-frame" inert={pickerOpen ? true : undefined}>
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
          {game !== 'forever' && (
            <input
              type="text"
              aria-label="Realm"
              placeholder="Realm"
              value={realm}
              onChange={(event) => setRealm(event.target.value)}
            />
          )}
          <input
            type="text"
            aria-label="Character name"
            placeholder="Character name"
            value={characterName}
            onChange={(event) => setCharacterName(event.target.value)}
          />
          <button type="submit">Search</button>
        </form>
        <div className="header-tools">
          <div className="toggle game-switch" role="group" aria-label="Game">
            <button
              ref={foreverSwitchRef}
              type="button"
              aria-pressed={game === 'forever'}
              disabled={pickerOpen}
              onClick={() => setGame('forever')}
            >
              Forever
            </button>
            <button
              ref={midnightSwitchRef}
              type="button"
              aria-pressed={game === 'midnight'}
              disabled={pickerOpen}
              onClick={() => setGame('midnight')}
            >
              Midnight
            </button>
          </div>
          <span
            className={healthy ? 'status-dot is-ok' : 'status-dot'}
            title={status}
            role="img"
            aria-label={status}
          />
        </div>
      </header>
      <main>
        <div className="layout">
          {(character || characterNote) && (
            <CharacterSheet character={character} note={characterNote} />
          )}
          <section className="guide" aria-label="Ask the Armory">
            <h2 className="guide-title">Ask the Armory</h2>
            <form onSubmit={onAsk}>
              <input
                type="text"
                value={askQuery}
                aria-label="Ask"
                placeholder="Ask about gear, e.g. best neck for a Shadow Priest"
                onChange={(event) => setAskQuery(event.target.value)}
              />
              <button type="submit" disabled={asking || !game}>
                Ask
              </button>
            </form>
            {asking && <p>Asking…</p>}
            {askError && <p>{askError}</p>}
            {answer && <AskAnswer answer={answer} />}
          </section>
        </div>
      </main>
      </div>
    </>
  )
}

export default App
