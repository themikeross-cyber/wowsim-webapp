import { useEffect, useId, useRef, useState } from 'react'

function apiUrl(path) {
  return `${import.meta.env.VITE_API_URL}${path}`
}

export function authFetch(path, options = {}) {
  return fetch(apiUrl(path), {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
}

export function goBattlenet(region) {
  const code = String(region || '').toLowerCase() === 'eu' ? 'eu' : 'us'
  window.location.href = apiUrl(`/api/auth/battlenet?region=${code}`)
}

export function authBannerText(params) {
  const authError = params.get('authError')
  if (authError === 'battlenet_unconfigured') return 'Battle.net sign-in is not available right now.'
  if (authError === 'battlenet') return 'Battle.net sign-in did not complete.'
  if (authError) return 'Sign-in did not complete.'
  if (params.get('verified') === '1') return 'Email verified. You are signed in.'
  if (params.get('signedIn') === 'battlenet') return 'Signed in with Battle.net.'
  return ''
}

function accountLabel(user) {
  if (user?.battleTag) return user.battleTag
  if (user?.email) return user.email
  return 'Account'
}

export function AuthBanner({ message, onDismiss }) {
  if (!message) return null
  return (
    <p className="auth-banner" role="status">
      <span>{message}</span>
      <button type="button" onClick={onDismiss}>
        Dismiss
      </button>
    </p>
  )
}

export function AccountControls({
  user,
  region,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onSignIn,
  onSignOut,
  onCharacters,
  onHistory,
  onDelete,
}) {
  const rootRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return undefined
    function onPointer(event) {
      if (!rootRef.current?.contains(event.target)) onCloseMenu()
    }
    function onKey(event) {
      if (event.key === 'Escape') onCloseMenu()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen, onCloseMenu])

  if (!user) {
    return (
      <button type="button" className="account-button" onClick={onSignIn}>
        Sign in
      </button>
    )
  }

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        type="button"
        className="account-button"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        onClick={onToggleMenu}
      >
        {accountLabel(user)}
      </button>
      {menuOpen && (
        <div className="account-pop" role="menu">
          {user.hasBattlenet ? (
            <button type="button" role="menuitem" onClick={onCharacters}>
              My Characters
            </button>
          ) : (
            <button type="button" role="menuitem" onClick={() => goBattlenet(region)}>
              Connect Battle.net
            </button>
          )}
          <button type="button" role="menuitem" onClick={onHistory}>
            History
          </button>
          <button type="button" role="menuitem" onClick={onSignOut}>
            Sign out
          </button>
          <div className="account-rule" role="separator" />
          <button type="button" role="menuitem" className="account-delete" onClick={onDelete}>
            Delete account
          </button>
        </div>
      )}
    </div>
  )
}

function SignInForm({ onSignedIn }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [unverified, setUnverified] = useState(false)

  function switchMode(next) {
    setMode(next)
    setError('')
    setSuccess('')
    setUnverified(false)
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (busy) return
    const trimmed = email.trim()
    if (!trimmed || !password) {
      setError('Enter an email and password')
      setSuccess('')
      return
    }

    setBusy(true)
    setError('')
    setSuccess('')
    setUnverified(false)
    try {
      const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login'
      const res = await authFetch(path, {
        method: 'POST',
        body: JSON.stringify({ email: trimmed, password }),
      })
      const data = await res.json().catch(() => null)
      if (mode === 'register') {
        if (res.status === 201) {
          setSuccess(data?.message || 'Check your email to verify your account')
          setPassword('')
          return
        }
        setError(data?.error || 'Could not create the account')
        return
      }
      if (res.status === 200 && data?.user) {
        onSignedIn(data.user)
        return
      }
      if (res.status === 403) {
        setUnverified(true)
        setError(data?.error || 'Please verify your email before signing in')
        return
      }
      setError(data?.error || 'Could not sign in')
    } catch {
      setError("Couldn't reach the account service")
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    if (busy) return
    const trimmed = email.trim()
    if (!trimmed) {
      setError('Enter an email and password')
      return
    }
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const res = await authFetch('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: trimmed }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.error || 'Could not resend the verification email')
        return
      }
      setUnverified(false)
      setSuccess(data?.message || 'Verification email sent')
    } catch {
      setError("Couldn't reach the account service")
    } finally {
      setBusy(false)
    }
  }

  const submitLabel = busy
    ? mode === 'register'
      ? 'Creating account…'
      : 'Signing in…'
    : mode === 'register'
      ? 'Create account'
      : 'Sign in'

  return (
    <>
      <div className="game-switch auth-switch" role="group" aria-label="Email account">
        <button type="button" aria-pressed={mode === 'login'} onClick={() => switchMode('login')}>
          Sign in
        </button>
        <button type="button" aria-pressed={mode === 'register'} onClick={() => switchMode('register')}>
          Create account
        </button>
      </div>
      <form className="auth-form" onSubmit={onSubmit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            minLength={mode === 'register' ? 10 : undefined}
            maxLength={mode === 'register' ? 128 : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {mode === 'register' && <span className="auth-hint">At least 10 characters</span>}
        </label>
        <button type="submit" disabled={busy}>
          {submitLabel}
        </button>
      </form>
      {error && <p className="auth-message is-error">{error}</p>}
      {unverified && (
        <button type="button" className="auth-text-button" onClick={resend} disabled={busy}>
          Resend verification email
        </button>
      )}
      {success && <p className="auth-message">{success}</p>}
    </>
  )
}

export function SignInModal({ open, region, onClose, onSignedIn }) {
  const titleId = useId()
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    panelRef.current?.focus()
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="auth-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        className="auth-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="auth-panel-head">
          <h2 id={titleId}>Sign in</h2>
          <button type="button" className="auth-text-button" onClick={onClose}>
            Close
          </button>
        </div>
        <button type="button" className="auth-battlenet" onClick={() => goBattlenet(region)}>
          Continue with Battle.net
        </button>
        <p className="auth-divider">or with email</p>
        <SignInForm onSignedIn={onSignedIn} />
      </div>
    </div>
  )
}

function worldOf(value) {
  return value === 'forever' ? 'forever' : 'midnight'
}

function worldLabel(value) {
  return worldOf(value) === 'forever' ? 'Forever' : 'Midnight'
}

function WorldBadge({ game }) {
  const world = worldOf(game)
  return <span className={`world-badge is-${world}`}>{worldLabel(world)}</span>
}

function characterMeta(character) {
  return [
    character.level != null ? `Level ${character.level}` : '',
    character.className || '',
    character.realm || '',
    character.region ? String(character.region).toUpperCase() : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

function relativeTime(value) {
  const time = new Date(value).getTime()
  if (!Number.isFinite(time)) return ''
  const delta = Math.max(0, Date.now() - time)
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  if (delta < minute) return 'just now'
  if (delta < hour) {
    const minutes = Math.floor(delta / minute)
    return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`
  }
  if (delta < day) {
    const hours = Math.floor(delta / hour)
    return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  }
  const days = Math.floor(delta / day)
  if (days < 30) return days === 1 ? '1 day ago' : `${days} days ago`
  const months = Math.floor(days / 30)
  if (months < 12) return months === 1 ? '1 month ago' : `${months} months ago`
  const years = Math.floor(days / 365)
  return years === 1 ? '1 year ago' : `${years} years ago`
}

function metricLabel(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return ''
  return `${Math.round(value).toLocaleString('en-US')} ${label}`
}

function searchMeta(row) {
  return [
    row.level != null ? `Level ${row.level}` : '',
    row.className || '',
    row.realm || '',
    row.region ? String(row.region).toUpperCase() : '',
    relativeTime(row.searchedAt),
  ]
    .filter(Boolean)
    .join(' · ')
}

function simMeta(row) {
  const engine = [row.engine, row.engineVersion].filter(Boolean).join(' ')
  const hps = typeof row.hps === 'number' && row.hps > 0 ? metricLabel(row.hps, 'HPS') : ''
  return [row.spec || '', metricLabel(row.dps, 'DPS'), hps, engine, relativeTime(row.createdAt)]
    .filter(Boolean)
    .join(' · ')
}

export function CharacterPicker({ open, region, onClose, onSelect }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const [query, setQuery] = useState('')
  const [world, setWorld] = useState('all')
  const [characters, setCharacters] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    panelRef.current?.focus()
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return undefined
    const controller = new AbortController()
    let ignore = false
    setLoading(true)
    setError('')
    setExpired(false)
    setCharacters([])
    setQuery('')
    setWorld('all')
    authFetch('/api/auth/characters', { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null)
        if (ignore) return
        if (res.status === 401 && data?.code === 'BATTLENET_EXPIRED') {
          setExpired(true)
          setError(data.error || 'Battle.net session expired, sign in again')
          return
        }
        if (!res.ok) {
          setError(data?.error || 'Could not load Battle.net characters')
          return
        }
        setCharacters(Array.isArray(data?.characters) ? data.characters : [])
      })
      .catch((error) => {
        if (ignore || error?.name === 'AbortError') return
        setError('Could not load Battle.net characters')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
      controller.abort()
    }
  }, [open])

  if (!open) return null

  const needle = query.trim().toLowerCase()
  const inWorld = world === 'all' ? characters : characters.filter((character) => worldOf(character.game) === world)
  const visible = needle
    ? inWorld.filter((character) => {
        const haystack = [character.name, character.className, character.realm, character.region]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(needle)
      })
    : inWorld

  return (
    <div
      className="auth-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        className="auth-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="auth-panel-head">
          <h2 id={titleId}>My Characters</h2>
          <button type="button" className="auth-text-button" onClick={onClose}>
            Close
          </button>
        </div>
        {loading && <p className="auth-message">Loading characters...</p>}
        {error && <p className="auth-message is-error">{error}</p>}
        {expired && (
          <button type="button" onClick={() => goBattlenet(region)}>
            Reconnect Battle.net
          </button>
        )}
        {!loading && !expired && !error && (
          <>
            <div className="game-switch is-triple" role="group" aria-label="World">
              <button type="button" aria-pressed={world === 'all'} onClick={() => setWorld('all')}>
                All
              </button>
              <button type="button" aria-pressed={world === 'midnight'} onClick={() => setWorld('midnight')}>
                Midnight
              </button>
              <button type="button" aria-pressed={world === 'forever'} onClick={() => setWorld('forever')}>
                Forever
              </button>
            </div>
            <input
              type="search"
              aria-label="Filter characters"
              placeholder="Search characters"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {visible.length === 0 ? (
              <p className="auth-message">
                {characters.length === 0 ? 'No characters on this Battle.net account.' : 'No characters match.'}
              </p>
            ) : (
              <ul className="character-list">
                {visible.map((character) => (
                  <li key={`${worldOf(character.game)}-${character.region}-${character.realmSlug}-${character.name}`}>
                    <button type="button" className="character-row" onClick={() => onSelect(character)}>
                      <span className="character-row-name">
                        <strong>{character.name}</strong>
                        <WorldBadge game={character.game} />
                      </span>
                      <span>{characterMeta(character)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export function HistoryModal({ open, onClose, onSelect }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const [tab, setTab] = useState('searches')
  const [searches, setSearches] = useState([])
  const [sims, setSims] = useState([])
  const [loading, setLoading] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return undefined
    panelRef.current?.focus()
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return undefined
    const controller = new AbortController()
    let ignore = false
    setLoading(true)
    setClearing(false)
    setError('')
    setSearches([])
    setSims([])
    setTab('searches')
    authFetch('/api/auth/history', { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null)
        if (ignore) return
        if (!res.ok) {
          setError(data?.error || 'Could not load history')
          return
        }
        setSearches(Array.isArray(data?.searches) ? data.searches : [])
        setSims(Array.isArray(data?.sims) ? data.sims : [])
      })
      .catch((error) => {
        if (ignore || error?.name === 'AbortError') return
        setError('Could not load history')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
      controller.abort()
    }
  }, [open])

  async function clearHistory() {
    if (clearing || (searches.length === 0 && sims.length === 0)) return
    setClearing(true)
    setError('')
    try {
      const res = await authFetch('/api/auth/history', { method: 'DELETE' })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.error || 'Could not clear history')
        return
      }
      setSearches([])
      setSims([])
    } catch {
      setError('Could not clear history')
    } finally {
      setClearing(false)
    }
  }

  if (!open) return null

  const rows = tab === 'sims' ? sims : searches

  return (
    <div
      className="auth-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        className="auth-panel is-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="auth-panel-head">
          <h2 id={titleId}>History</h2>
          <button type="button" className="auth-text-button" onClick={onClose}>
            Close
          </button>
        </div>
        {loading && <p className="auth-message">Loading history...</p>}
        {error && <p className="auth-message is-error">{error}</p>}
        {!loading && (
          <>
            <div className="game-switch" role="group" aria-label="History">
              <button type="button" aria-pressed={tab === 'searches'} onClick={() => setTab('searches')}>
                Searches
              </button>
              <button type="button" aria-pressed={tab === 'sims'} onClick={() => setTab('sims')}>
                Sims
              </button>
            </div>
            {rows.length === 0 ? (
              error ? null : <p className="auth-message">{tab === 'sims' ? 'No past sims.' : 'No recent searches.'}</p>
            ) : (
              <ul className="character-list">
                {rows.map((row) => (
                  <li key={row.id ?? `${row.game}-${row.region}-${row.realm}-${row.name}-${row.searchedAt || row.createdAt}`}>
                    <button type="button" className="character-row" onClick={() => onSelect(row)}>
                      <span className="character-row-name">
                        <strong>{row.name}</strong>
                        <WorldBadge game={row.game} />
                      </span>
                      <span>{tab === 'sims' ? simMeta(row) : searchMeta(row)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="auth-clear"
              onClick={clearHistory}
              disabled={clearing || (searches.length === 0 && sims.length === 0)}
            >
              {clearing ? 'Clearing…' : 'Clear history'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ContactModal({ open, onClose }) {
  const titleId = useId()
  const counterId = useId()
  const panelRef = useRef(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    setName('')
    setEmail('')
    setMessage('')
    setWebsite('')
    setBusy(false)
    setError('')
    setSent(false)
    panelRef.current?.focus()
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  async function onSubmit(event) {
    event.preventDefault()
    if (busy || sent) return
    const cleanName = name.trim()
    const cleanEmail = email.trim()
    const cleanMessage = message.trim()
    if (!cleanName || cleanName.length > 100) {
      setError('Name must be 1 to 100 characters')
      return
    }
    if (!cleanEmail || cleanEmail.length > 254 || !emailPattern.test(cleanEmail)) {
      setError('Invalid email')
      return
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 2000) {
      setError('Message must be 10 to 2000 characters')
      return
    }

    setBusy(true)
    setError('')
    try {
      const res = await fetch(apiUrl('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          message: cleanMessage,
          website,
        }),
      })
      const data = await res.json().catch(() => null)
      if (res.status === 429) {
        setError(data?.error || 'Too many messages, try again later')
        return
      }
      if (!res.ok) {
        setError(data?.error || "Couldn't send the message")
        return
      }
      setSent(true)
    } catch {
      setError("Couldn't send the message")
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div
      className="auth-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        className="auth-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="auth-panel-head">
          <h2 id={titleId}>Contact</h2>
          <button type="button" className="auth-text-button" onClick={onClose}>
            Close
          </button>
        </div>
        {sent ? (
          <p className="auth-message">Message sent.</p>
        ) : (
          <form className="auth-form" noValidate onSubmit={onSubmit}>
            <label>
              Name
              <input
                type="text"
                autoComplete="name"
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label>
              Message
              <textarea
                maxLength={2000}
                value={message}
                aria-describedby={counterId}
                onChange={(event) => setMessage(event.target.value)}
              />
            </label>
            <p id={counterId} className="auth-counter">
              {message.length} / 2000
            </p>
            <input
              className="auth-honeypot"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
            <button type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Send'}
            </button>
          </form>
        )}
        {error && <p className="auth-message is-error">{error}</p>}
      </div>
    </div>
  )
}

export function DeleteAccountModal({ open, onClose, onDeleted }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return undefined
    setBusy(false)
    setError('')
    panelRef.current?.focus()
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  async function confirm() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const res = await authFetch('/api/auth/account', { method: 'DELETE' })
      const data = await res.json().catch(() => null)
      if (res.status !== 200) {
        setError(data?.error || 'Could not delete the account')
        return
      }
      onDeleted()
    } catch {
      setError("Couldn't delete the account")
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div
      className="auth-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        className="auth-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="auth-panel-head">
          <h2 id={titleId}>Delete account</h2>
          <button type="button" className="auth-text-button" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="auth-message">
          Deleting this account permanently removes your WoWsim99 account, its Battle.net link, and saved search and
          sim history. Your Blizzard account is not affected.
        </p>
        {error && <p className="auth-message is-error">{error}</p>}
        <div className="auth-actions">
          <button type="button" className="auth-text-button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="auth-danger" onClick={confirm} disabled={busy}>
            {busy ? 'Deleting…' : 'Delete account'}
          </button>
        </div>
      </div>
    </div>
  )
}
