import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const QUALITY_NAMES = ['poor', 'common', 'uncommon', 'rare', 'epic', 'legendary', 'artifact', 'heirloom']

const STAT_LABELS = {
  strength: 'Str',
  agility: 'Agi',
  intellect: 'Int',
  stamina: 'Sta',
  spirit: 'Spi',
  spellDamage: 'Spell',
  healing: 'Heal',
  attackPower: 'AP',
  crit: 'Crit',
  hit: 'Hit',
  haste: 'Haste',
  armor: 'Armor',
  defense: 'Def',
}

export function qualityName(value) {
  if (typeof value === 'number' && QUALITY_NAMES[value]) return QUALITY_NAMES[value]
  if (typeof value === 'string') {
    const key = value.trim().toLowerCase()
    return QUALITY_NAMES.includes(key) ? key : ''
  }
  return ''
}

function sourceLabel(source) {
  if (typeof source === 'string') return source.trim()
  if (!source || typeof source !== 'object') return ''
  return [source.instance, source.encounter]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(' · ')
}

function statPills(stats) {
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return []
  return Object.entries(stats)
    .filter(([, value]) => typeof value === 'number' && Number.isFinite(value) && value !== 0)
    .sort((left, right) => Math.abs(right[1]) - Math.abs(left[1]))
    .slice(0, 4)
    .map(([key, value]) => {
      const sign = value > 0 ? '+' : ''
      const label = STAT_LABELS[key] || key.replace(/([A-Z])/g, ' $1').trim()
      return `${sign}${value} ${label}`
    })
}

function highestLevel(options) {
  if (!Array.isArray(options) || options.length === 0) return null
  return options.reduce((max, value) => (value > max ? value : max), options[0])
}

function CandidateRow({ candidate, game, level, onLevel, onUse }) {
  const quality = qualityName(candidate.quality)
  const qualityAttr = quality ? { 'data-quality': quality } : {}
  const source = sourceLabel(candidate.source)
  const pills = game === 'forever' || candidate.statsScaled === true ? statPills(candidate.stats) : []
  const options = Array.isArray(candidate.levelOptions) ? candidate.levelOptions : []

  return (
    <li className="gear-candidate">
      <button type="button" className="gear-candidate-main" onClick={onUse}>
        <span className="gear-icon" {...qualityAttr} aria-hidden={candidate.iconUrl ? undefined : true}>
          {candidate.iconUrl ? <img src={candidate.iconUrl} alt="" /> : null}
        </span>
        <span className="gear-candidate-copy">
          <span className="gear-name" {...qualityAttr}>{candidate.name}</span>
          {source && <span className="gear-candidate-source">{source}</span>}
          {pills.length > 0 && (
            <span className="gear-stat-pills">
              {pills.map((pill) => <span key={pill}>{pill}</span>)}
            </span>
          )}
        </span>
        {game === 'forever' && (
          <span className="gear-candidate-meta">
            {candidate.requiredLevel != null && <span>Req Lv {candidate.requiredLevel}</span>}
            {candidate.itemLevel != null && <span>iLvl {candidate.itemLevel}</span>}
          </span>
        )}
        {candidate.recommended && <span className="gear-rec">Recommended</span>}
      </button>
      {game === 'midnight' && options.length > 0 && (
        <div className="gear-levels" role="group" aria-label={`Item level for ${candidate.name}`}>
          {options.map((option) => (
            <button
              key={option}
              type="button"
              className="gear-level"
              aria-pressed={option === level}
              onClick={() => onLevel(option)}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </li>
  )
}

function CandidateGroup({ title, candidates, game, levelFor, onLevel, onUse }) {
  if (candidates.length === 0) return null
  return (
    <section className="gear-candidate-group">
      <h3>{title}</h3>
      <ul>
        {candidates.map((candidate) => (
          <CandidateRow
            key={candidate.itemId}
            candidate={candidate}
            game={game}
            level={levelFor(candidate)}
            onLevel={(option) => onLevel(candidate.itemId, option)}
            onUse={() => onUse(candidate)}
          />
        ))}
      </ul>
    </section>
  )
}

export default function GearSwap({ open, slot, slotLabel, character, game, onClose, onSelect }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const searchRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const [query, setQuery] = useState('')
  const [levels, setLevels] = useState({})
  const [enchantChoice, setEnchantChoice] = useState('keep')
  const [status, setStatus] = useState('idle')
  const [payload, setPayload] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return undefined
    const controller = new AbortController()
    const params = new URLSearchParams({
      game,
      region: String(character?.region || '').toLowerCase(),
      name: character?.name || '',
      slot,
    })
    if (game === 'midnight' && character?.realm) params.set('realm', character.realm)

    setQuery('')
    setLevels({})
    setEnchantChoice('keep')
    setStatus('loading')
    setPayload(null)
    setError('')

    async function load() {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/items/candidates?${params}`, {
          credentials: 'include',
          signal: controller.signal,
        })
        const data = await res.json().catch(() => null)
        if (controller.signal.aborted) return
        if (!res.ok) {
          setStatus('error')
          setError(data?.error || "Couldn't load gear options")
          return
        }
        setPayload(data)
        setStatus('ready')
      } catch (loadError) {
        if (loadError?.name === 'AbortError') return
        setStatus('error')
        setError("Couldn't load gear options")
      }
    }

    void load()
    return () => controller.abort()
  }, [open, slot, game, character?.region, character?.realm, character?.name])

  useEffect(() => {
    if (!open) return undefined
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus())
    function onKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const nodes = [...panel.querySelectorAll('button, input, select, [href], [tabindex]:not([tabindex="-1"])')]
        .filter((node) => !node.disabled)
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, status])

  if (!open) return null

  const candidates = Array.isArray(payload?.candidates) ? payload.candidates : []
  const enchants = Array.isArray(payload?.enchants)
    ? payload.enchants.filter((enchant) => (
      enchant
      && Number.isInteger(enchant.enchantId)
      && enchant.enchantId > 0
      && typeof enchant.name === 'string'
      && enchant.name.trim()
    ))
    : []
  const enchantValue = enchantChoice === 'none' || enchants.some((enchant) => String(enchant.enchantId) === enchantChoice)
    ? enchantChoice
    : 'keep'
  const equippedId = character?.items?.[slot]?.itemId
  const canApplyEnchant = Number.isInteger(equippedId) && equippedId > 0 && enchantValue !== 'keep'
  const needle = query.trim().toLowerCase()
  const filtered = needle
    ? candidates.filter((candidate) => {
      const name = typeof candidate?.name === 'string' ? candidate.name.toLowerCase() : ''
      return name.includes(needle) || sourceLabel(candidate?.source).toLowerCase().includes(needle)
    })
    : candidates
  const recommended = filtered.filter((candidate) => candidate?.recommended === true)
  const others = filtered.filter((candidate) => candidate?.recommended !== true)
  const message = typeof payload?.message === 'string' ? payload.message.trim() : ''

  function levelFor(candidate) {
    const options = Array.isArray(candidate.levelOptions) ? candidate.levelOptions : []
    const chosen = levels[candidate.itemId]
    if (options.includes(chosen)) return chosen
    return highestLevel(options)
  }

  function choose(candidate) {
    const itemId = candidate?.itemId
    if (!Number.isInteger(itemId) || itemId <= 0) return
    const picked = levelFor(candidate)
    const fromItem = candidate.itemLevel
    const itemLevel = Number.isInteger(picked) && picked >= 1 && picked <= 1000
      ? picked
      : Number.isInteger(fromItem) && fromItem >= 1 && fromItem <= 1000
        ? fromItem
        : null
    const stats = candidate.stats && typeof candidate.stats === 'object' ? candidate.stats : null
    const source = typeof candidate.source === 'string' || (candidate.source && typeof candidate.source === 'object')
      ? candidate.source
      : null
    const armor = typeof candidate.armor === 'number' && Number.isFinite(candidate.armor) ? candidate.armor : null
    const spells = Array.isArray(candidate.spells) ? candidate.spells : []
    const itemSubclass = typeof candidate.itemSubclass === 'string' ? candidate.itemSubclass : ''
    const baseItemLevel = Number.isInteger(candidate.baseItemLevel) ? candidate.baseItemLevel : null
    const statsScaled = game !== 'midnight' || candidate.statsScaled === true
    onSelect({
      ...enchantFields(),
      slot,
      itemId,
      itemLevel,
      name: typeof candidate.name === 'string' ? candidate.name : 'Replacement',
      iconUrl: typeof candidate.iconUrl === 'string' ? candidate.iconUrl : '',
      quality: qualityName(candidate.quality),
      requiredLevel: Number.isInteger(candidate.requiredLevel) ? candidate.requiredLevel : null,
      stats,
      source,
      armor,
      spells,
      itemSubclass,
      baseItemLevel,
      statsScaled,
    })
  }

  function enchantFields() {
    if (enchantValue === 'none') return { enchantId: null, enchantName: 'No enchant' }
    const chosen = enchants.find((enchant) => String(enchant.enchantId) === enchantValue)
    if (!chosen) return { enchantName: '' }
    return { enchantId: chosen.enchantId, enchantName: chosen.name.trim() }
  }

  function applyCurrent() {
    const equipped = character?.items?.[slot]
    const itemId = equipped?.itemId
    if (!Number.isInteger(itemId) || itemId <= 0 || enchantValue === 'keep') return
    const tip = equipped.tooltip && typeof equipped.tooltip === 'object' ? equipped.tooltip : null
    const fromItem = equipped.itemLevel
    const fromTip = tip?.itemLevel
    const itemLevel = Number.isInteger(fromItem) && fromItem >= 1 && fromItem <= 1000
      ? fromItem
      : Number.isInteger(fromTip) && fromTip >= 1 && fromTip <= 1000
        ? fromTip
        : null
    onSelect({
      ...enchantFields(),
      slot,
      itemId,
      itemLevel,
      name: typeof equipped.name === 'string' ? equipped.name : 'Equipped item',
      iconUrl: typeof equipped.iconUrl === 'string' ? equipped.iconUrl : '',
      quality: qualityName(equipped.quality || tip?.quality),
      requiredLevel: Number.isInteger(tip?.requiredLevel) ? tip.requiredLevel : null,
      stats: tip?.stats ?? null,
      armor: typeof tip?.armor === 'number' && Number.isFinite(tip.armor) ? tip.armor : null,
      spells: Array.isArray(tip?.spells) ? tip.spells : [],
      itemSubclass: typeof tip?.itemSubclass === 'string' ? tip.itemSubclass : '',
      statsScaled: true,
      tooltip: tip ? { ...tip } : null,
    })
  }

  return createPortal(
    <div className="gear-swap-layer" onMouseDown={onClose}>
      <div
        ref={panelRef}
        className="gear-swap-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="gear-swap-head">
          <h2 id={titleId}>Swap {slotLabel}</h2>
          <button type="button" className="gear-swap-close" onClick={onClose}>Close</button>
        </div>
        {status === 'loading' && <p className="gear-swap-status">Loading gear...</p>}
        {status === 'error' && <p className="gear-swap-status is-error">{error}</p>}
        {status === 'ready' && (
          <>
            {message && <p className="gear-swap-note">{message}</p>}
            {candidates.length > 0 && (
              <input
                ref={searchRef}
                type="search"
                value={query}
                aria-label="Filter gear"
                placeholder="Search name or source"
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
            {enchants.length > 0 && (
              <div className="gear-enchant-row">
                <label className="gear-enchant">
                  <span>Enchant</span>
                  <select
                    aria-label="Enchant"
                    value={enchantValue}
                    onChange={(event) => setEnchantChoice(event.target.value)}
                  >
                    <option value="keep">Keep current enchant</option>
                    <option value="none">No enchant</option>
                    {enchants.map((enchant) => {
                      const summary = typeof enchant.summary === 'string' ? enchant.summary.trim() : ''
                      const label = summary ? `${enchant.name.trim()} - ${summary}` : enchant.name.trim()
                      return (
                        <option key={enchant.enchantId} value={String(enchant.enchantId)}>
                          {label}
                        </option>
                      )
                    })}
                  </select>
                </label>
                {canApplyEnchant && (
                  <button type="button" className="gear-enchant-apply" onClick={applyCurrent}>
                    Apply enchant to current item
                  </button>
                )}
              </div>
            )}
            {candidates.length === 0 && !message && (
              <p className="gear-swap-status">No equippable items for this slot.</p>
            )}
            {candidates.length > 0 && filtered.length === 0 && (
              <p className="gear-swap-status">No matching items.</p>
            )}
            <div className="gear-swap-list">
              <CandidateGroup
                title="Recommended for your spec"
                candidates={recommended}
                game={game}
                levelFor={levelFor}
                onLevel={(itemId, option) => setLevels((current) => ({ ...current, [itemId]: option }))}
                onUse={choose}
              />
              <CandidateGroup
                title="Other equippable items"
                candidates={others}
                game={game}
                levelFor={levelFor}
                onLevel={(itemId, option) => setLevels((current) => ({ ...current, [itemId]: option }))}
                onUse={choose}
              />
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
