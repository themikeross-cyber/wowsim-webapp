import { useEffect, useId, useRef, useState } from 'react'

function realmSlug(name) {
  return name.trim().toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-')
}

function realmLabel(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function isThunderhorn(realm) {
  return realm.slug === 'thunderhorn' || realm.name.toLowerCase() === 'thunderhorn'
}

function NameMatch({ name, query }) {
  const needle = query.trim()
  if (!needle) return name
  const index = name.toLowerCase().indexOf(needle.toLowerCase())
  if (index < 0) return name
  return (
    <>
      {name.slice(0, index)}
      <strong>{name.slice(index, index + needle.length)}</strong>
      {name.slice(index + needle.length)}
    </>
  )
}

export default function RealmCombobox({ game, region, value, onChange }) {
  const listId = useId()
  const [realms, setRealms] = useState([])
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(() => realmLabel(value))
  const [filtering, setFiltering] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const textRef = useRef(text)
  const editingRef = useRef(false)
  const typedDuringLoadRef = useRef(false)

  valueRef.current = value
  onChangeRef.current = onChange
  textRef.current = text

  useEffect(() => {
    if (editingRef.current || typedDuringLoadRef.current) return
    if (failed || realms.length === 0) {
      setText(realmLabel(value))
      return
    }
    const match = realms.find((realm) => realm.slug === value)
    if (!match) return
    setText(match.name)
    setFiltering(false)
  }, [value, failed, realms])

  useEffect(() => {
    if (game !== 'midnight') return undefined

    const controller = new AbortController()
    let ignore = false
    editingRef.current = false
    typedDuringLoadRef.current = false
    setRealms([])
    setFailed(false)
    setOpen(false)

    fetch(
      `${import.meta.env.VITE_API_URL}/api/realms?region=${encodeURIComponent(region.toLowerCase())}`,
      { signal: controller.signal },
    )
      .then(async (res) => {
        if (ignore) return
        if (!res.ok) throw new Error('realms')
        const data = await res.json()
        if (ignore) return
        if (!Array.isArray(data?.realms)) throw new Error('realms')
        const list = data.realms.filter((realm) => realm?.name && realm?.slug)
        setRealms(list)
        setFailed(false)
        if (editingRef.current || typedDuringLoadRef.current) {
          typedDuringLoadRef.current = false
          const typed = textRef.current.trim().toLowerCase()
          const match = typed
            ? list.find((realm) => realm.name.toLowerCase() === typed)
            : undefined
          if (match) {
            editingRef.current = false
            onChangeRef.current(match.slug)
            setText(match.name)
            setFiltering(false)
          }
          return
        }

        const current = list.find((realm) => realm.slug === valueRef.current)
        if (current && valueRef.current) {
          setText(current.name)
          setFiltering(false)
          return
        }

        const thunderhorn = list.find(isThunderhorn)
        if (thunderhorn) {
          onChangeRef.current(thunderhorn.slug)
          setText(thunderhorn.name)
          setFiltering(false)
          return
        }

        onChangeRef.current('')
        setText('')
        setFiltering(false)
      })
      .catch((error) => {
        if (ignore || error?.name === 'AbortError') return
        setRealms([])
        setFailed(true)
      })

    return () => {
      ignore = true
      controller.abort()
    }
  }, [game, region])

  const needle = text.trim().toLowerCase()
  const visible =
    !filtering || !needle
      ? realms
      : realms.filter((realm) => realm.name.toLowerCase().includes(needle))
  const safeIndex = visible.length === 0 ? -1 : Math.min(activeIndex, visible.length - 1)
  const activeId = safeIndex >= 0 ? `${listId}-option-${safeIndex}` : undefined

  useEffect(() => {
    if (!open || !activeId) return
    document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [open, activeId])

  function selectRealm(realm) {
    editingRef.current = false
    onChange(realm.slug)
    setText(realm.name)
    setFiltering(false)
    setOpen(false)
  }

  function openFull() {
    if (failed || realms.length === 0) return
    setFiltering(false)
    const selected = realms.findIndex((realm) => realm.slug === value)
    setActiveIndex(selected >= 0 ? selected : 0)
    setOpen(true)
  }

  function onInput(event) {
    const next = event.target.value
    editingRef.current = true
    setText(next)
    if (failed || realms.length === 0) {
      if (realms.length === 0 && !failed) typedDuringLoadRef.current = true
      onChange(realmSlug(next))
      setOpen(false)
      return
    }
    setFiltering(true)
    setActiveIndex(0)
    setOpen(realms.length > 0)
  }

  function onBlur() {
    editingRef.current = false
    setOpen(false)
    if (failed) {
      onChange(realmSlug(text))
      setFiltering(false)
      return
    }
    const match = realms.find((realm) => realm.name.toLowerCase() === text.trim().toLowerCase())
    if (match) {
      onChange(match.slug)
      setText(match.name)
      setFiltering(false)
      return
    }
    if (realms.length === 0) {
      setFiltering(false)
      return
    }
    const selected = realms.find((realm) => realm.slug === value)
    setText(selected ? selected.name : '')
    setFiltering(false)
  }

  function onKeyDown(event) {
    if (failed) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        openFull()
        return
      }
      setActiveIndex((index) => {
        const current = Math.min(index, Math.max(visible.length - 1, 0))
        return Math.min(current + 1, Math.max(visible.length - 1, 0))
      })
      return
    }

    if (event.key === 'ArrowUp') {
      if (!open) return
      event.preventDefault()
      setActiveIndex((index) => Math.max(Math.min(index, visible.length - 1) - 1, 0))
      return
    }

    if (event.key === 'Enter') {
      if (open && visible[safeIndex]) {
        event.preventDefault()
        selectRealm(visible[safeIndex])
      }
      return
    }

    if (event.key === 'Escape') {
      if (!open) return
      event.preventDefault()
      setOpen(false)
      setFiltering(false)
      const selected = realms.find((realm) => realm.slug === value)
      setText(selected ? selected.name : '')
      return
    }

    if (event.key === 'Tab' && open && visible[safeIndex]) {
      selectRealm(visible[safeIndex])
    }
  }

  return (
    <div className="realm-combobox">
      <input
        type="text"
        role="combobox"
        aria-label="Realm"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? activeId : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Realm"
        value={text}
        onChange={onInput}
        onClick={() => {
          if (!open) openFull()
        }}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
      {open && (
        <ul
          id={listId}
          className="realm-list"
          role="listbox"
          aria-label="Realms"
          onMouseDown={(event) => event.preventDefault()}
        >
          {visible.map((realm, index) => (
            <li
              key={realm.slug}
              id={`${listId}-option-${index}`}
              className={index === safeIndex ? 'realm-option is-active' : 'realm-option'}
              role="option"
              aria-selected={index === safeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => {
                event.preventDefault()
                selectRealm(realm)
              }}
            >
              <NameMatch name={realm.name} query={filtering ? text : ''} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
