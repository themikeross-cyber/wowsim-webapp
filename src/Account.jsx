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

export function AccountControls({ user, region, menuOpen, onToggleMenu, onCloseMenu, onSignIn, onSignOut, onCharacters }) {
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
          <button type="button" role="menuitem" onClick={onSignOut}>
            Sign out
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
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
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

export function CharacterPicker({ open, region, onClose, onSelect }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const [query, setQuery] = useState('')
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
  const visible = needle
    ? characters.filter((character) => {
        const haystack = [character.name, character.className, character.realm, character.region]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(needle)
      })
    : characters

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
                  <li key={`${character.region}-${character.realmSlug}-${character.name}`}>
                    <button type="button" className="character-row" onClick={() => onSelect(character)}>
                      <strong>{character.name}</strong>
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
