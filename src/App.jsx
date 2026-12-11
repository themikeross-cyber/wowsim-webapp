import { useEffect, useRef, useState } from 'react'
import {
  AccountControls,
  AuthBanner,
  CharacterPicker,
  ContactModal,
  DeleteAccountModal,
  HistoryModal,
  SignInModal,
  authBannerText,
  authFetch,
} from './Account.jsx'
import CharacterSheet, { FrameFiligree, buildCharacterContext, characterKey } from './CharacterSheet.jsx'
import RealmCombobox from './RealmCombobox.jsx'
import { foreverSample, midnightSample } from './sampleCharacter.js'

const ASK_CHIPS = [
  'Critique my gear & stats',
  'What should I upgrade next?',
  'Check my enchants & gems',
]

function askContextText(character, simReport, game) {
  const spec = typeof character.activeSpec === 'string' ? character.activeSpec.trim() : ''
  const className = typeof character.class === 'string' ? character.class.trim() : ''
  const role = [spec, className].filter(Boolean).join(' ')
  const name = typeof character.name === 'string' && character.name.trim()
    ? character.name.trim()
    : 'this character'
  let text = role ? `Asking about ${name} - ${role}` : `Asking about ${name}`
  const sim = simReport?.key === characterKey(character, game) ? simReport.result : null
  if (typeof sim?.dps === 'number' && Number.isFinite(sim.dps)) {
    text += ` · ${Math.round(sim.dps).toLocaleString('en-US')} DPS`
  }
  return text
}

function playWordmarkSheen(mark) {
  if (!mark || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  mark.classList.remove('is-sheen')
  void mark.offsetWidth
  mark.classList.add('is-sheen')
}

function Wordmark() {
  const numRef = useRef(null)

  useEffect(() => {
    playWordmarkSheen(numRef.current)
  }, [])

  return (
    <h1
      className="wordmark"
      aria-label="WoWsim99"
      onMouseEnter={() => playWordmarkSheen(numRef.current)}
    >
      <span className="wordmark-crest" aria-hidden="true">
        <span className="wordmark-num" ref={numRef}>99</span>
      </span>
      <span className="wordmark-name" aria-hidden="true">WowSim</span>
    </h1>
  )
}

const EMBERS = [
  { left: '7%', top: '72%', size: '3px', delay: '0s', duration: '17s', drift: '16px' },
  { left: '14%', top: '84%', size: '2px', delay: '-4s', duration: '21s', drift: '-12px' },
  { left: '22%', top: '63%', size: '4px', delay: '-9s', duration: '19s', drift: '20px' },
  { left: '31%', top: '78%', size: '2px', delay: '-2s', duration: '24s', drift: '10px' },
  { left: '39%', top: '88%', size: '3px', delay: '-12s', duration: '18s', drift: '-18px' },
  { left: '47%', top: '68%', size: '2px', delay: '-6s', duration: '22s', drift: '14px' },
  { left: '54%', top: '80%', size: '5px', delay: '-15s', duration: '20s', drift: '-8px' },
  { left: '62%', top: '74%', size: '2px', delay: '-1s', duration: '16s', drift: '18px' },
  { left: '69%', top: '86%', size: '3px', delay: '-8s', duration: '23s', drift: '-14px' },
  { left: '76%', top: '66%', size: '2px', delay: '-11s', duration: '18s', drift: '12px' },
  { left: '83%', top: '82%', size: '4px', delay: '-5s', duration: '21s', drift: '-20px' },
  { left: '91%', top: '71%', size: '2px', delay: '-14s', duration: '19s', drift: '8px' },
  { left: '18%', top: '48%', size: '2px', delay: '-7s', duration: '26s', drift: '10px' },
  { left: '58%', top: '42%', size: '2px', delay: '-18s', duration: '25s', drift: '-10px' },
  { left: '86%', top: '54%', size: '3px', delay: '-3s', duration: '22s', drift: '16px' },
  { left: '43%', top: '36%', size: '2px', delay: '-10s', duration: '28s', drift: '-6px' },
]

function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="backdrop-sky" />
      <div className="backdrop-vignette" />
      <div className="backdrop-fog" />
      <div className="embers">
        {EMBERS.map((ember, index) => (
          <span
            key={index}
            className="ember"
            style={{
              '--left': ember.left,
              '--top': ember.top,
              '--size': ember.size,
              '--delay': ember.delay,
              '--duration': ember.duration,
              '--drift': ember.drift,
            }}
          />
        ))}
      </div>
    </div>
  )
}

const dontKnow = "I don't know"
const samples = { forever: foreverSample, midnight: midnightSample }
const foreverUnavailable =
  "Live Forever characters aren't available from Blizzard yet, showing a sample"
const loadFailed = "Couldn't load the live character, showing a sample"

function liveCharacterMessage(status, data) {
  if (status === 404) return 'Character not found'
  if (status === 400) return data?.error || "Couldn't load the live character"
  if (status === 501) return 'Forever armory is not available right now'
  return "Couldn't load the live character"
}

function realmSlug(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/\s+/g, '-')
}

function characterQuery(game, selection) {
  const params = new URLSearchParams({
    game,
    region: selection.region,
    name: selection.name,
  })
  if (game === 'midnight' && selection.realm) params.set('realm', selection.realm)
  return params.toString()
}

function ownedSelection(entry) {
  const game = entry?.game === 'forever' ? 'forever' : entry?.game === 'midnight' ? 'midnight' : ''
  const region = String(entry?.region || '').toLowerCase() === 'eu' ? 'eu' : 'us'
  const displayName = typeof entry?.name === 'string' ? entry.name.trim() : ''
  const slug = typeof entry?.characterSlug === 'string' ? entry.characterSlug.trim() : ''
  const name = game === 'forever' ? slug || displayName : displayName
  const realmSource = typeof entry?.realmSlug === 'string' && entry.realmSlug.trim() ? entry.realmSlug : entry?.realm
  const realm = realmSlug(realmSource)
  if (game !== 'midnight' && game !== 'forever') return null
  if (!name) return null
  if (game === 'midnight' && !realm) return null
  return { game, region, realm: game === 'midnight' ? realm : '', name }
}

function defaultCharacterQuery(game) {
  if (game === 'forever') return 'game=forever&region=us&name=xaryu-forever'
  return 'game=midnight&region=us&realm=thunderhorn&name=digikaz'
}

function isDontKnow(answer) {
  return String(answer ?? '').trim().replace(/\.+$/, '') === dontKnow
}

function AskAnswer({ answer, question }) {
  const unknown = isDontKnow(answer.answer)
  const source = answer.source
  const document = source?.document || ''
  const section = source?.section ?? ''

  return (
    <article className="ask-answer">
      {question && <p className="source-line">You asked: {question}</p>}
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

function WorldPicker({ closing, onChoose, onClosed, suspended = false }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    if (suspended) return undefined
    const dialog = dialogRef.current
    if (!dialog) return undefined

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
  }, [suspended])

  function onAnimationEnd(event) {
    if (event.target !== event.currentTarget || event.pseudoElement) return
    if (event.animationName === 'picker-out') onClosed()
  }

  return (
    <div
      ref={dialogRef}
      className={closing ? 'world-picker is-closing' : 'world-picker'}
      role="dialog"
      aria-modal={suspended ? undefined : 'true'}
      aria-labelledby="choose-world-title"
      inert={suspended ? true : undefined}
      onAnimationEnd={onAnimationEnd}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) event.preventDefault()
      }}
    >
      <div className="world-panel ornate">
        <FrameFiligree />
        <p className="world-kicker">WoWsim99</p>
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
  const [askedQuestion, setAskedQuestion] = useState('')
  const [simReport, setSimReport] = useState(null)
  const askRequestRef = useRef(0)
  const askingRef = useRef(false)
  const askInputRef = useRef(null)
  const searchRequestRef = useRef(0)
  const pendingCharacterRef = useRef(null)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [user, setUser] = useState(null)
  const [authBanner, setAuthBanner] = useState('')
  const [signInOpen, setSignInOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [charactersOpen, setCharactersOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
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
    const pending = pendingCharacterRef.current
    const selected = pending && pending.game === requested ? pending : null
    const requestId = ++searchRequestRef.current
    const controller = new AbortController()
    let ignore = false
    const query = selected
      ? characterQuery(requested, selected)
      : defaultCharacterQuery(requested)

    setCharacter(null)
    setCharacterNote('Loading character...')

    fetch(`${import.meta.env.VITE_API_URL}/api/character?${query}`, {
      signal: controller.signal,
      credentials: 'include',
    })
      .then(async (res) => {
        if (ignore || searchRequestRef.current !== requestId) return
        if (res.status === 200) {
          const data = await res.json()
          if (ignore || searchRequestRef.current !== requestId) return
          setCharacter(data)
          setCharacterNote('')
          if (selected) setSearchError('')
          return
        }
        if (selected) {
          const data = await res.json().catch(() => null)
          if (ignore || searchRequestRef.current !== requestId) return
          const message = liveCharacterMessage(res.status, data)
          setSearchError(message)
          setCharacter(null)
          setCharacterNote(message)
          return
        }
        setCharacter(samples[requested])
        setCharacterNote(
          requested === 'forever' && res.status === 501 ? foreverUnavailable : loadFailed,
        )
      })
      .catch((error) => {
        if (ignore || error?.name === 'AbortError' || searchRequestRef.current !== requestId) return
        if (selected) {
          setSearchError("Couldn't load the live character")
          setCharacter(null)
          setCharacterNote("Couldn't load the live character")
          return
        }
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

  useEffect(() => {
    askRequestRef.current += 1
    setAskQuery('')
    setAskedQuestion('')
    setAnswer(null)
    setAskError('')
    setAsking(false)
    const pending = pendingCharacterRef.current
    if (pending && pending.game === game) {
      setCharacterName(pending.name)
      setRegion(pending.region === 'eu' ? 'EU' : 'US')
      if (pending.realm) setRealm(pending.realm)
    } else {
      setCharacterName('')
      pendingCharacterRef.current = null
    }
    setSearchError('')
    setSearching(false)
  }, [game])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const banner = authBannerText(params)
    const openCharacters = params.get('signedIn') === 'battlenet'
    if (banner) {
      setAuthBanner(banner)
      params.delete('verified')
      params.delete('signedIn')
      params.delete('authError')
      const next = params.toString()
      const url = `${window.location.pathname}${next ? `?${next}` : ''}${window.location.hash}`
      window.history.replaceState(null, '', url)
    }
    authFetch('/api/auth/me')
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json().catch(() => null)
        if (!data?.user) return
        setUser(data.user)
        if (openCharacters && data.user.hasBattlenet) setCharactersOpen(true)
      })
      .catch(() => {})
  }, [])

  function closePicker() {
    if (!pickerOpen) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPickerOpen(false)
      return
    }
    setPickerClosing(true)
  }

  async function loadLiveCharacter(selection) {
    const requestId = ++searchRequestRef.current
    const params = characterQuery(selection.game, selection)
    setSearching(true)
    setSearchError('')
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/character?${params}`, {
        credentials: 'include',
      })
      const data = await res.json().catch(() => null)
      if (searchRequestRef.current !== requestId) return
      if (res.status === 200) {
        setCharacter(data)
        setCharacterNote('')
        setSearchError('')
        return
      }
      setSearchError(liveCharacterMessage(res.status, data))
    } catch {
      if (searchRequestRef.current !== requestId) return
      setSearchError("Couldn't load the live character")
    } finally {
      if (searchRequestRef.current === requestId) setSearching(false)
    }
  }

  function selectOwnedCharacter(entry) {
    const selection = ownedSelection(entry)
    if (!selection) return
    setCharactersOpen(false)
    setHistoryOpen(false)
    setAccountOpen(false)
    setRegion(selection.region === 'eu' ? 'EU' : 'US')
    if (selection.realm) setRealm(selection.realm)
    setCharacterName(selection.name)
    setSearchError('')
    closePicker()
    if (game !== selection.game) {
      pendingCharacterRef.current = selection
      setGame(selection.game)
      return
    }
    pendingCharacterRef.current = null
    void loadLiveCharacter(selection)
  }

  async function onSignOut() {
    setAccountOpen(false)
    setCharactersOpen(false)
    setHistoryOpen(false)
    setAuthBanner('')
    try {
      await authFetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // The local session still clears if the network call fails.
    }
    setUser(null)
  }

  function reportSim(key, result) {
    setSimReport(result ? { key, result } : null)
  }

  async function askQuestion(rawQuestion) {
    const question = rawQuestion.trim()
    if (!question || askingRef.current || !game) return
    setAskQuery(question)

    const requestId = ++askRequestRef.current
    askingRef.current = true
    setAsking(true)
    setAskError('')
    setAnswer(null)
    setAskedQuestion('')

    const body = { question, game }
    if (character) {
      const activeSim = simReport?.key === characterKey(character, game) ? simReport.result : null
      const characterContext = buildCharacterContext(character, game, activeSim)
      if (characterContext) body.characterContext = characterContext
    }

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => null)
      if (askRequestRef.current !== requestId) return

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
      setAskedQuestion(question)
      setAskQuery('')
      askInputRef.current?.focus()
    } catch {
      if (askRequestRef.current !== requestId) return
      setAskError('Ask failed, try again')
    } finally {
      if (askRequestRef.current === requestId) {
        askingRef.current = false
        setAsking(false)
      }
    }
  }

  function onAsk(event) {
    event.preventDefault()
    void askQuestion(askQuery)
  }

  async function onCharacterSearch(event) {
    event.preventDefault()
    if (!game || searching) return

    const name = characterName.trim()
    if (!name) {
      setSearchError('Enter a character name')
      return
    }
    if (game === 'midnight' && !realm.trim()) {
      setSearchError('Select a realm')
      return
    }

    const requestId = ++searchRequestRef.current
    const params = new URLSearchParams({
      game,
      region: region.toLowerCase(),
      name,
    })
    if (game === 'midnight') params.set('realm', realm)

    setSearching(true)
    setSearchError('')

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/character?${params}`, {
        credentials: 'include',
      })
      const data = await res.json().catch(() => null)
      if (searchRequestRef.current !== requestId) return

      if (res.status === 200) {
        setCharacter(data)
        setCharacterNote('')
        setSearchError('')
        return
      }
      if (res.status === 404) {
        setSearchError('Character not found')
        return
      }
      if (res.status === 400) {
        setSearchError(data?.error || "Couldn't load the live character")
        return
      }
      if (res.status === 501) {
        setSearchError('Forever armory is not available right now')
        return
      }
      setSearchError("Couldn't load the live character")
    } catch {
      if (searchRequestRef.current !== requestId) return
      setSearchError("Couldn't load the live character")
    } finally {
      if (searchRequestRef.current === requestId) setSearching(false)
    }
  }

  return (
    <>
      {pickerOpen && (
        <WorldPicker
          closing={pickerClosing}
          onChoose={chooseGame}
          onClosed={onPickerClosed}
          suspended={signInOpen || charactersOpen || historyOpen || contactOpen || deleteOpen}
        />
      )}
      <AuthBanner message={authBanner} onDismiss={() => setAuthBanner('')} />
      <Backdrop />
      <div className="app-frame" inert={pickerOpen ? true : undefined}>
      <header>
        <Wordmark />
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
            <RealmCombobox
              game={game}
              region={region}
              value={realm}
              onChange={setRealm}
            />
          )}
          <input
            type="text"
            aria-label="Character name"
            placeholder="Character name"
            value={characterName}
            onChange={(event) => setCharacterName(event.target.value)}
          />
          <button type="submit" disabled={searching || !game}>
            {searching ? 'Searching…' : 'Search'}
          </button>
          {searchError && <p className="search-note">{searchError}</p>}
        </form>
        <div className="header-tools">
          <AccountControls
            user={user}
            region={region}
            menuOpen={accountOpen}
            onToggleMenu={() => setAccountOpen((open) => !open)}
            onCloseMenu={() => setAccountOpen(false)}
            onSignIn={() => {
              setAccountOpen(false)
              setSignInOpen(true)
            }}
            onSignOut={onSignOut}
            onCharacters={() => {
              setAccountOpen(false)
              setCharactersOpen(true)
            }}
            onHistory={() => {
              setAccountOpen(false)
              setHistoryOpen(true)
            }}
            onDelete={() => {
              setAccountOpen(false)
              setDeleteOpen(true)
            }}
          />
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
            <CharacterSheet
              key={character?.name ?? 'loading'}
              character={character}
              note={characterNote}
              game={game}
              onSimResult={reportSim}
            />
          )}
          <section className="guide ornate" aria-label="Ask the Armory">
            <FrameFiligree />
            <h2 className="guide-title">Ask the Armory</h2>
            {character && (
              <>
                <p className="ask-context">{askContextText(character, simReport, game)}</p>
                <div className="ask-chips" role="group" aria-label="Character questions">
                  {ASK_CHIPS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={asking || !game}
                      onClick={() => askQuestion(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </>
            )}
            <form onSubmit={onAsk}>
              <input
                ref={askInputRef}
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
            {answer && <AskAnswer answer={answer} question={askedQuestion} />}
          </section>
        </div>
      </main>
      <footer className="site-footer">
        <p>WoWsim99 is an unaffiliated fan project and is not endorsed by Blizzard Entertainment.</p>
        <button type="button" onClick={() => setContactOpen(true)}>
          Contact
        </button>
      </footer>
      </div>
      <SignInModal
        open={signInOpen}
        region={region}
        onClose={() => setSignInOpen(false)}
        onSignedIn={(next) => {
          setUser(next)
          setSignInOpen(false)
          setAuthBanner('Signed in.')
        }}
      />
      <CharacterPicker
        open={charactersOpen}
        region={region}
        onClose={() => setCharactersOpen(false)}
        onSelect={selectOwnedCharacter}
      />
      <HistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onSelect={selectOwnedCharacter}
      />
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
      <DeleteAccountModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => {
          setDeleteOpen(false)
          setAccountOpen(false)
          setCharactersOpen(false)
          setHistoryOpen(false)
          setUser(null)
          setAuthBanner('Account deleted')
        }}
      />
    </>
  )
}

export default App
