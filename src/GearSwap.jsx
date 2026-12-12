import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import ItemTooltip from './ItemTooltip.jsx'

const QUALITY_NAMES = ['poor', 'common', 'uncommon', 'rare', 'epic', 'legendary', 'artifact', 'heirloom']
const PREVIEW_DELAY_MS = 160

const PRIMARY_STATS = new Set([
  'strength', 'agility', 'intellect', 'stamina', 'spirit', 'armor',
  'str', 'agi', 'int', 'sta', 'spi',
])

const SHORT_STATS = [
  ['criticalstrike', 'Crit'],
  ['crit', 'Crit'],
  ['haste', 'Haste'],
  ['mastery', 'Mastery'],
  ['versatility', 'Vers'],
  ['vers', 'Vers'],
  ['hit', 'Hit'],
  ['leech', 'Leech'],
  ['avoidance', 'Avoid'],
  ['speed', 'Speed'],
  ['spelldamage', 'Spell'],
  ['spellpower', 'Spell'],
  ['healing', 'Heal'],
  ['attackpower', 'AP'],
  ['defense', 'Def'],
  ['dodge', 'Dodge'],
  ['parry', 'Parry'],
  ['block', 'Block'],
]

const FULL_STATS = {
  strength: 'Strength',
  agility: 'Agility',
  intellect: 'Intellect',
  stamina: 'Stamina',
  spirit: 'Spirit',
  spelldamage: 'Spell Damage',
  spellpower: 'Spell Power',
  healing: 'Healing',
  attackpower: 'Attack Power',
  crit: 'Critical Strike',
  criticalstrike: 'Critical Strike',
  hit: 'Hit',
  haste: 'Haste',
  mastery: 'Mastery',
  versatility: 'Versatility',
  vers: 'Versatility',
  armor: 'Armor',
  defense: 'Defense',
  leech: 'Leech',
  speed: 'Speed',
  avoidance: 'Avoidance',
  dodge: 'Dodge',
  parry: 'Parry',
  block: 'Block',
}

export function qualityName(value) {
  if (typeof value === 'number' && QUALITY_NAMES[value]) return QUALITY_NAMES[value]
  if (typeof value === 'string') {
    const key = value.trim().toLowerCase()
    return QUALITY_NAMES.includes(key) ? key : ''
  }
  return ''
}

function canHover() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => !canHover())
  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)')
    const onChange = () => setCoarse(!media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return coarse
}

function sourceLabel(source) {
  if (typeof source === 'string') return source.trim()
  if (!source || typeof source !== 'object') return ''
  return [source.instance, source.encounter]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(' · ')
}

function shownSource(candidate) {
  const source = sourceLabel(candidate?.source)
  const name = typeof candidate?.name === 'string' ? candidate.name.trim() : ''
  if (!source) return ''
  if (name && source.toLowerCase() === name.toLowerCase()) return ''
  return source
}

function normalizeStat(name) {
  return String(name || '').toLowerCase().replace(/[^a-z]/g, '')
}

function statEntries(stats) {
  if (Array.isArray(stats)) {
    return stats.flatMap((stat) => {
      if (!stat || typeof stat !== 'object') return []
      const key = typeof stat.name === 'string' ? stat.name.trim() : ''
      const value = typeof stat.value === 'number' && Number.isFinite(stat.value) ? stat.value : null
      if (!key || value === 0) return []
      return [{ key, value }]
    })
  }
  if (!stats || typeof stats !== 'object') return []
  return Object.entries(stats).flatMap(([key, value]) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value === 0) return []
    return [{ key, value }]
  })
}

function shortStatLabel(name) {
  const norm = normalizeStat(name)
  if (!norm || PRIMARY_STATS.has(norm)) return ''
  for (const [key, label] of SHORT_STATS) {
    if (norm === key || norm.startsWith(key)) return label
  }
  const pretty = String(name).replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').trim()
  if (!pretty) return ''
  return pretty.charAt(0).toUpperCase() + pretty.slice(1)
}

function fullStatName(name) {
  const norm = normalizeStat(name)
  if (FULL_STATS[norm]) return FULL_STATS[norm]
  const raw = String(name || '').trim()
  if (!raw) return ''
  const spaced = raw.replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').trim()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

function secondaryStatLine(stats) {
  const labels = []
  const seen = new Set()
  for (const entry of statEntries(stats)) {
    const label = shortStatLabel(entry.key)
    if (!label) continue
    const id = label.toLowerCase()
    if (seen.has(id)) continue
    seen.add(id)
    labels.push(label)
    if (labels.length >= 4) break
  }
  return labels.join(' · ')
}

function spellTexts(spells) {
  if (!Array.isArray(spells)) return []
  return spells.flatMap((spell) => {
    if (typeof spell === 'string' && spell.trim()) return [spell.trim()]
    if (spell && typeof spell === 'object') {
      return [spell.description, spell.name].filter((part) => typeof part === 'string' && part.trim())
    }
    return []
  })
}

function effectPill(spells) {
  const texts = spellTexts(spells)
  if (texts.length === 0) return ''
  const blob = texts.join('\n').toLowerCase()
  if (/\b(proc|chance)\b/.test(blob) || /\bon hit\b/.test(blob)) return 'Proc'
  return 'Effect'
}

function finiteArmor(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function tooltipStatRows(stats, withValues) {
  const rows = []
  const seen = new Set()
  for (const entry of statEntries(stats)) {
    const norm = normalizeStat(entry.key)
    if (!norm || norm === 'armor') continue
    const name = fullStatName(entry.key)
    if (!name || seen.has(name)) continue
    seen.add(name)
    if (withValues && entry.value != null) rows.push({ name, value: entry.value })
    else rows.push({ name })
  }
  return rows
}

function tooltipSpells(spells) {
  return spellTexts(spells).map((description) => ({ description }))
}

function needsScaledPreview(candidate, level, game) {
  if (game !== 'midnight') return false
  if (candidate?.statsScaled === true) {
    const base = candidate.baseItemLevel
    if (!Number.isInteger(base) || !Number.isInteger(level)) return false
    return base !== level
  }
  return true
}

function candidateTooltipItem(candidate, level, game, preview) {
  const itemLevel = Number.isInteger(level) ? level : candidate.itemLevel ?? null
  const needsPreview = needsScaledPreview(candidate, itemLevel, game)
  const ready = needsPreview && preview?.status === 'ready' && preview.statsScaled === true
  const tooltip = {}
  const quality = qualityName(candidate.quality)
  if (quality) tooltip.quality = quality
  if (itemLevel != null) tooltip.itemLevel = itemLevel
  if (typeof candidate.requiredLevel === 'number') tooltip.requiredLevel = candidate.requiredLevel
  const subclass = typeof candidate.itemSubclass === 'string' ? candidate.itemSubclass.trim() : ''
  if (subclass && !/^miscellaneous$/i.test(subclass)) tooltip.itemSubclass = subclass
  const spells = tooltipSpells(ready && Array.isArray(preview.spells) && preview.spells.length > 0
    ? preview.spells
    : candidate.spells)
  if (spells.length > 0) tooltip.spells = spells

  if (!needsPreview) {
    const stats = tooltipStatRows(candidate.stats, true)
    if (stats.length > 0) tooltip.stats = stats
    const armor = finiteArmor(candidate.armor)
    if (armor != null) tooltip.armor = armor
  } else if (ready) {
    const stats = tooltipStatRows(preview.stats, true)
    if (stats.length > 0) tooltip.stats = stats
    const armor = finiteArmor(preview.armor)
    if (armor != null) tooltip.armor = armor
  } else {
    const stats = tooltipStatRows(candidate.stats, false)
    if (stats.length > 0) tooltip.stats = stats
    tooltip.scaleNote = preview?.status === 'loading'
      ? 'Scaled stats loading...'
      : itemLevel != null
        ? `Stats scale to iLvl ${itemLevel} in sim`
        : 'Stats scale in sim'
  }

  return {
    name: typeof candidate.name === 'string' ? candidate.name : '',
    quality,
    itemLevel,
    tooltip,
  }
}

function highestLevel(options) {
  if (!Array.isArray(options) || options.length === 0) return null
  return options.reduce((max, value) => (value > max ? value : max), options[0])
}

function previewKey(itemId, itemLevel) {
  return `${itemId}:${itemLevel}`
}

function hasIcon(url) {
  return typeof url === 'string' && url.trim() !== ''
}

function IconFallback() {
  return (
    <svg className="gear-icon-fallback" viewBox="0 0 32 32" aria-hidden="true">
      <path
        fill="currentColor"
        opacity="0.28"
        d="M16 3.2l9.2 3.4v9.1c0 5.6-3.7 9.5-9.2 12.3-5.5-2.8-9.2-6.7-9.2-12.3V6.6L16 3.2z"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        d="M16 4.4l7.8 2.9v8.1c0 4.7-3.1 8-7.8 10.4-4.7-2.4-7.8-5.7-7.8-10.4V7.3L16 4.4z"
      />
      <path
        fill="currentColor"
        d="M16 10.1l1.35 2.8 3.05.4-2.22 2.15.55 3.1L16 17.1l-2.73 1.45.55-3.1-2.22-2.15 3.05-.4z"
      />
    </svg>
  )
}

function CandidateRow({
  candidate,
  game,
  level,
  preview,
  slotLabel,
  coarse,
  onLevel,
  onUse,
  onWatch,
  onUnwatch,
}) {
  const hotRef = useRef({ hover: false, focus: false })
  const levelRef = useRef(level)
  const onWatchRef = useRef(onWatch)
  const onUnwatchRef = useRef(onUnwatch)

  useEffect(() => {
    onWatchRef.current = onWatch
    onUnwatchRef.current = onUnwatch
  }, [onWatch, onUnwatch])

  useEffect(() => {
    const previous = levelRef.current
    levelRef.current = level
    if (previous === level) return
    if (!(hotRef.current.hover || hotRef.current.focus)) return
    onUnwatchRef.current(candidate, previous)
    onWatchRef.current(candidate, level)
  }, [level, candidate])

  const quality = qualityName(candidate.quality)
  const qualityAttr = quality ? { 'data-quality': quality } : {}
  const source = shownSource(candidate)
  const statLine = secondaryStatLine(candidate.stats)
  const effect = effectPill(candidate.spells)
  const options = Array.isArray(candidate.levelOptions) ? candidate.levelOptions : []
  const showLevels = game === 'midnight' && options.length > 0
  const showMeta = game === 'forever' && (candidate.requiredLevel != null || candidate.itemLevel != null)
  const tooltipItem = candidateTooltipItem(candidate, level, game, preview)

  function onPointerEnter() {
    hotRef.current.hover = true
    onWatch(candidate, level)
  }

  function onPointerLeave() {
    hotRef.current.hover = false
    if (!hotRef.current.focus) onUnwatch(candidate, level)
  }

  function onFocus() {
    hotRef.current.focus = true
    onWatch(candidate, level)
  }

  function onBlur(event) {
    if (event.currentTarget.contains(event.relatedTarget)) return
    hotRef.current.focus = false
    if (!hotRef.current.hover) onUnwatch(candidate, level)
  }

  function onActivate(event) {
    if (event.detail !== 0 && !canHover()) return
    event.stopPropagation()
    onUse()
  }

  return (
    <li
      className="gear-candidate"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <ItemTooltip item={tooltipItem} slot={slotLabel} tabIndex={-1}>
        <div className={showLevels || showMeta || coarse ? 'gear-candidate-row' : 'gear-candidate-row is-solo'}>
          <button type="button" className="gear-candidate-main" onClick={onActivate}>
            <span className="gear-icon" {...qualityAttr}>
              {hasIcon(candidate.iconUrl)
                ? <img src={candidate.iconUrl} alt="" />
                : <IconFallback />}
            </span>
            <span className="gear-candidate-copy">
              <span className="gear-candidate-title">
                <span className="gear-name" {...qualityAttr}>{candidate.name}</span>
                {candidate.recommended && <span className="gear-rec">Recommended</span>}
              </span>
              {source && <span className="gear-candidate-source">{source}</span>}
              {(statLine || effect) && (
                <span className="gear-stat-pills">
                  {statLine && <span className="gear-stat-line">{statLine}</span>}
                  {effect && <span className="gear-effect">{effect}</span>}
                </span>
              )}
            </span>
          </button>
          {(showLevels || showMeta || coarse) && (
            <div className="gear-candidate-side">
              {showLevels && (
                <div className="gear-levels" role="group" aria-label={`Item level for ${candidate.name}`}>
                  {options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className="gear-level"
                      aria-pressed={option === level}
                      onClick={(event) => {
                        event.stopPropagation()
                        onLevel(option)
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
              {showMeta && (
                <span className="gear-candidate-meta">
                  {candidate.requiredLevel != null && <span>Req Lv {candidate.requiredLevel}</span>}
                  {candidate.itemLevel != null && <span>iLvl {candidate.itemLevel}</span>}
                </span>
              )}
              {coarse && (
                <button
                  type="button"
                  className="gear-candidate-equip"
                  aria-label={`Equip ${candidate.name}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    onUse()
                  }}
                >
                  Equip
                </button>
              )}
            </div>
          )}
        </div>
      </ItemTooltip>
    </li>
  )
}

function CandidateGroup({
  title,
  candidates,
  game,
  levelFor,
  previewFor,
  slotLabel,
  coarse,
  onLevel,
  onUse,
  onWatch,
  onUnwatch,
}) {
  if (candidates.length === 0) return null
  return (
    <section className="gear-candidate-group">
      <h3>{title}</h3>
      <ul>
        {candidates.map((candidate) => {
          const level = levelFor(candidate)
          return (
            <CandidateRow
              key={candidate.itemId}
              candidate={candidate}
              game={game}
              level={level}
              preview={previewFor(candidate.itemId, level)}
              slotLabel={slotLabel}
              coarse={coarse}
              onLevel={(option) => onLevel(candidate.itemId, option)}
              onUse={() => onUse(candidate)}
              onWatch={onWatch}
              onUnwatch={onUnwatch}
            />
          )
        })}
      </ul>
    </section>
  )
}

export default function GearSwap({ open, slot, slotLabel, character, game, onClose, onSelect }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const searchRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const characterRef = useRef(character)
  const slotRef = useRef(slot)
  const previewRef = useRef({})
  const previewTimersRef = useRef(new Map())
  const previewAbortRef = useRef(new Map())
  const coarse = useCoarsePointer()

  useEffect(() => {
    onCloseRef.current = onClose
    characterRef.current = character
    slotRef.current = slot
  }, [onClose, character, slot])
  const [query, setQuery] = useState('')
  const [levels, setLevels] = useState({})
  const [enchantChoice, setEnchantChoice] = useState('keep')
  const [status, setStatus] = useState('idle')
  const [payload, setPayload] = useState(null)
  const [error, setError] = useState('')
  const [previews, setPreviews] = useState({})

  function putPreview(key, entry) {
    const next = { ...previewRef.current, [key]: entry }
    previewRef.current = next
    setPreviews(next)
  }

  function watchPreview(candidate, level) {
    const itemId = candidate?.itemId
    if (!needsScaledPreview(candidate, level, game)) return
    if (!Number.isInteger(itemId) || itemId <= 0) return
    if (!Number.isInteger(level) || level < 1 || level > 1000) return
    const key = previewKey(itemId, level)
    if (previewRef.current[key] || previewTimersRef.current.has(key)) return
    const timer = window.setTimeout(() => {
      previewTimersRef.current.delete(key)
      void loadPreview(itemId, level, key)
    }, PREVIEW_DELAY_MS)
    previewTimersRef.current.set(key, timer)
  }

  function unwatchPreview(candidate, level) {
    const key = previewKey(candidate?.itemId, level)
    const timer = previewTimersRef.current.get(key)
    if (!timer) return
    window.clearTimeout(timer)
    previewTimersRef.current.delete(key)
  }

  function loadPreview(itemId, itemLevel, key) {
    if (previewRef.current[key]) return undefined
    putPreview(key, { status: 'loading' })
    const controller = new AbortController()
    previewAbortRef.current.set(key, controller)
    const current = characterRef.current
    const className = typeof current?.class === 'string' ? current.class.trim() : ''
    const specName = typeof current?.spec === 'string' && current.spec.trim()
      ? current.spec.trim()
      : typeof current?.activeSpec === 'string' ? current.activeSpec.trim() : ''
    const params = new URLSearchParams({
      game: 'midnight',
      itemId: String(itemId),
      itemLevel: String(itemLevel),
      slot: slotRef.current || 'head',
    })
    if (className && specName) {
      params.set('class', className)
      params.set('spec', specName)
    }
    return fetch(`${import.meta.env.VITE_API_URL}/api/items/preview?${params}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null)
        if (controller.signal.aborted) return
        if (!res.ok || data?.statsScaled !== true) {
          putPreview(key, { status: 'fallback', statsScaled: false })
          return
        }
        putPreview(key, {
          status: 'ready',
          statsScaled: true,
          stats: Array.isArray(data.stats) ? data.stats : [],
          armor: finiteArmor(data.armor),
          spells: Array.isArray(data.spells) ? data.spells : [],
        })
      })
      .catch((loadError) => {
        if (loadError?.name === 'AbortError' || controller.signal.aborted) return
        putPreview(key, { status: 'fallback', statsScaled: false })
      })
      .finally(() => {
        if (previewAbortRef.current.get(key) === controller) previewAbortRef.current.delete(key)
      })
  }

  useEffect(() => () => {
    for (const timer of previewTimersRef.current.values()) window.clearTimeout(timer)
    previewTimersRef.current.clear()
    for (const controller of previewAbortRef.current.values()) controller.abort()
    previewAbortRef.current.clear()
  }, [])

  useEffect(() => {
    if (open) return undefined
    for (const timer of previewTimersRef.current.values()) window.clearTimeout(timer)
    previewTimersRef.current.clear()
    return undefined
  }, [open])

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
        .filter((node) => !node.disabled && node.tabIndex >= 0)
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

  function previewFor(itemId, level) {
    if (!Number.isInteger(itemId) || !Number.isInteger(level)) return null
    return previews[previewKey(itemId, level)] ?? null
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
    const cached = Number.isInteger(itemLevel) ? previews[previewKey(itemId, itemLevel)] : null
    const previewReady = cached?.status === 'ready' && cached.statsScaled === true
    const exact = !needsScaledPreview(candidate, itemLevel, game)
    const stats = previewReady
      ? cached.stats
      : candidate.stats && typeof candidate.stats === 'object' ? candidate.stats : null
    const source = typeof candidate.source === 'string' || (candidate.source && typeof candidate.source === 'object')
      ? candidate.source
      : null
    const armor = previewReady
      ? finiteArmor(cached.armor)
      : exact && typeof candidate.armor === 'number' && Number.isFinite(candidate.armor) ? candidate.armor : null
    const spells = Array.isArray(candidate.spells) ? candidate.spells : []
    const itemSubclass = typeof candidate.itemSubclass === 'string' ? candidate.itemSubclass : ''
    const baseItemLevel = Number.isInteger(candidate.baseItemLevel) ? candidate.baseItemLevel : null
    const statsScaled = previewReady || exact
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

  const showControls = candidates.length > 0 || enchants.length > 0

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
            {showControls && (
              <div className="gear-swap-controls">
                {candidates.length > 0 && (
                  <input
                    ref={searchRef}
                    className="gear-swap-search"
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
                previewFor={previewFor}
                slotLabel={slotLabel}
                coarse={coarse}
                onLevel={(itemId, option) => setLevels((current) => ({ ...current, [itemId]: option }))}
                onUse={choose}
                onWatch={watchPreview}
                onUnwatch={unwatchPreview}
              />
              <CandidateGroup
                title="Other equippable items"
                candidates={others}
                game={game}
                levelFor={levelFor}
                previewFor={previewFor}
                slotLabel={slotLabel}
                coarse={coarse}
                onLevel={(itemId, option) => setLevels((current) => ({ ...current, [itemId]: option }))}
                onUse={choose}
                onWatch={watchPreview}
                onUnwatch={unwatchPreview}
              />
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
