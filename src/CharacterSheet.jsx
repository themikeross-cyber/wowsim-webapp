import { useEffect, useRef, useState } from 'react'
import GearSwap from './GearSwap.jsx'
import ItemTooltip from './ItemTooltip.jsx'

const leftSlots = [
  ['head', 'Head'],
  ['neck', 'Neck'],
  ['shoulders', 'Shoulders'],
  ['back', 'Back'],
  ['chest', 'Chest'],
  ['wrist', 'Wrist'],
]

const rightSlots = [
  ['hands', 'Hands'],
  ['waist', 'Waist'],
  ['legs', 'Legs'],
  ['feet', 'Feet'],
  ['ring1', 'Ring 1'],
  ['ring2', 'Ring 2'],
  ['trinket1', 'Trinket 1'],
  ['trinket2', 'Trinket 2'],
]

const weaponSlots = [
  ['mainHand', 'Main hand'],
  ['offHand', 'Off hand'],
]

const STAT_FIELDS = [
  { key: 'health', label: 'Health' },
  { key: 'primary' },
  { key: 'strength', label: 'Strength' },
  { key: 'agility', label: 'Agility' },
  { key: 'intellect', label: 'Intellect' },
  { key: 'stamina', label: 'Stamina' },
  { key: 'attackPower', label: 'Attack Power' },
  { key: 'spellPower', label: 'Spell Power' },
  { key: 'crit', label: 'Crit', percent: true },
  { key: 'hit', label: 'Hit', percent: true },
  { key: 'haste', label: 'Haste', percent: true },
  { key: 'mastery', label: 'Mastery', percent: true },
  { key: 'versatility', label: 'Versatility', percent: true },
]

export function FrameFiligree() {
  return (
    <div className="filigree" aria-hidden="true">
      {['tl', 'tr', 'bl', 'br'].map((corner) => (
        <svg key={corner} className={`filigree-corner is-${corner}`} viewBox="0 0 72 72">
          <path d="M4 46V8h38" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M4 30c14 0 14-14 28-14" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M12 4v16M4 12h16" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M20 20c8 2 14 8 16 18" fill="none" stroke="currentColor" strokeWidth="0.8" />
          <circle cx="12" cy="12" r="1.7" fill="currentColor" />
          <path d="M30 8l2 4.4 4.4 2-4.4 2L30 21l-2-4.6-4.4-2 4.4-2z" fill="currentColor" />
        </svg>
      ))}
    </div>
  )
}

function pointerCanHover() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function swapMeta(swap) {
  const parts = []
  if (swap.requiredLevel != null) parts.push(`Req Lv ${swap.requiredLevel}`)
  if (swap.itemLevel != null) parts.push(`iLvl ${swap.itemLevel}`)
  return parts.join(' · ')
}

const SWAP_STAT_NAMES = {
  strength: 'Strength',
  agility: 'Agility',
  intellect: 'Intellect',
  stamina: 'Stamina',
  spirit: 'Spirit',
  spellDamage: 'Spell Damage',
  healing: 'Healing',
  attackPower: 'Attack Power',
  crit: 'Critical Strike',
  hit: 'Hit',
  haste: 'Haste',
  armor: 'Armor',
  defense: 'Defense',
}

function swapStatName(key) {
  if (SWAP_STAT_NAMES[key]) return SWAP_STAT_NAMES[key]
  const spaced = String(key).replace(/([A-Z])/g, ' $1').trim()
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : ''
}

function swapTooltipStats(stats) {
  if (!stats || typeof stats !== 'object') return []
  if (Array.isArray(stats)) {
    return stats.filter((stat) => stat && typeof stat === 'object' && (stat.name || stat.value != null))
  }
  return Object.entries(stats)
    .filter(([, value]) => typeof value === 'number' && Number.isFinite(value) && value !== 0)
    .map(([key, value]) => ({ name: swapStatName(key), value }))
    .filter((stat) => stat.name)
}

function swapTooltipSpells(spells) {
  if (!Array.isArray(spells)) return []
  return spells.flatMap((spell) => {
    if (typeof spell === 'string' && spell.trim()) return [{ description: spell.trim() }]
    if (spell && typeof spell === 'object' && (spell.description || spell.name)) return [spell]
    return []
  })
}

function swapStatNames(stats) {
  return swapTooltipStats(stats)
    .map((stat) => ({ name: stat.name }))
    .filter((stat) => stat.name)
}

function swapEnchantText(swap) {
  if (!swap || !Object.hasOwn(swap, 'enchantId') || swap.enchantId === undefined) return ''
  if (swap.enchantId === null) return 'No Enchant'
  if (!Number.isInteger(swap.enchantId) || swap.enchantId <= 0) return ''
  const name = typeof swap.enchantName === 'string' ? swap.enchantName.trim() : ''
  return name ? `Enchanted: ${name}` : 'Enchanted'
}

function swapTooltipItem(swap) {
  const unscaled = swap?.statsScaled === false
  const enchant = swapEnchantText(swap)
  const carried = !unscaled && swap?.tooltip && typeof swap.tooltip === 'object' ? { ...swap.tooltip } : null
  if (carried) {
    if (enchant) carried.enchant = enchant
    return {
      name: swap?.name || '',
      quality: swap?.quality || carried.quality || '',
      itemLevel: swap?.itemLevel ?? carried.itemLevel ?? null,
      tooltip: carried,
    }
  }
  const stats = unscaled ? swapStatNames(swap?.stats) : swapTooltipStats(swap?.stats)
  const spells = swapTooltipSpells(swap?.spells)
  const tooltip = {}
  if (swap?.quality) tooltip.quality = swap.quality
  if (swap?.itemLevel != null) tooltip.itemLevel = swap.itemLevel
  if (typeof swap?.requiredLevel === 'number') tooltip.requiredLevel = swap.requiredLevel
  if (stats.length > 0) tooltip.stats = stats
  if (!unscaled && typeof swap?.armor === 'number' && Number.isFinite(swap.armor) && swap.armor > 0) {
    tooltip.armor = swap.armor
  }
  const subclass = typeof swap?.itemSubclass === 'string' ? swap.itemSubclass.trim() : ''
  if (subclass) tooltip.itemSubclass = subclass
  if (spells.length > 0) tooltip.spells = spells
  if (enchant) tooltip.enchant = enchant
  if (unscaled) {
    tooltip.scaleNote = swap?.previewStatus === 'loading'
      ? 'Scaled stats loading...'
      : swap?.itemLevel != null
        ? `Stats scale to iLvl ${swap.itemLevel} in sim`
        : 'Stats scale in sim'
  }
  return {
    name: swap?.name || '',
    quality: swap?.quality || '',
    itemLevel: swap?.itemLevel ?? null,
    tooltip,
  }
}

function GearSlot({ label, item, swap, onOpen, onReset, allowEmpty = false }) {
  if (!item && !allowEmpty) return null
  const active = Boolean(swap)
  const enchantText = swapEnchantText(swap)
  const quality = item?.quality ? { 'data-quality': item.quality } : {}
  const swapQuality = swap?.quality ? { 'data-quality': swap.quality } : {}

  function onSlotClick(event) {
    if (event.target.closest('button')) return
    if (!pointerCanHover()) return
    onOpen()
  }

  return (
    <div className={active ? 'gear-slot is-swapped' : 'gear-slot'} onClick={onSlotClick}>
      {item ? (
        <ItemTooltip item={item} slot={label}>
          <div className="gear-icon" {...quality} aria-hidden={item.iconUrl ? undefined : true}>
            {item.iconUrl && <img src={item.iconUrl} alt="" />}
          </div>
          <div className="gear-copy">
            <p className="gear-slot-label">{label}</p>
            <p className="gear-name" {...quality}>
              {item.name}
            </p>
            {item.itemLevel != null && <p className="gear-ilvl">{item.itemLevel}</p>}
          </div>
        </ItemTooltip>
      ) : (
        <div className="gear-empty">
          <div className="gear-icon" aria-hidden="true" />
          <div className="gear-copy">
            <p className="gear-slot-label">{label}</p>
            <p className="gear-name">Empty</p>
          </div>
        </div>
      )}
      <button
        type="button"
        className="gear-swap-trigger"
        onClick={(event) => {
          event.stopPropagation()
          onOpen()
        }}
      >
        Swap
      </button>
      {active && (
        <div className="gear-swap-pick">
          <ItemTooltip item={swapTooltipItem(swap)} slot={label}>
            <span className="gear-icon" {...swapQuality} aria-hidden={swap.iconUrl ? undefined : true}>
              {swap.iconUrl ? <img src={swap.iconUrl} alt="" /> : null}
            </span>
            <span className="gear-copy">
              <span className="gear-swap-flag">Swapped</span>
              <span className="gear-name" {...swapQuality}>{swap.name}</span>
              {swapMeta(swap) && <span className="gear-ilvl">{swapMeta(swap)}</span>}
              {enchantText && <span className="gear-swap-enchant">{enchantText}</span>}
            </span>
          </ItemTooltip>
          <button
            type="button"
            className="gear-swap-reset"
            onClick={(event) => {
              event.stopPropagation()
              onReset()
            }}
          >
            Reset
          </button>
        </div>
      )}
    </div>
  )
}

function formatNumber(value) {
  return value.toLocaleString('en-US')
}

const simTimeoutMs = 3 * 60 * 1000
const emptySim = {
  phase: 'idle',
  status: '',
  stage: '',
  progress: 0,
  queuePosition: null,
  result: null,
  error: '',
}

function fightLengthText(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return ''
  const minutes = Math.round(seconds / 60)
  if (minutes >= 1) return `${minutes} min fight`
  return `${Math.round(seconds)} sec fight`
}

function finiteMetric(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function metricText(value) {
  const metric = finiteMetric(value)
  if (metric == null) return '—'
  return Math.round(metric).toLocaleString('en-US')
}

function simHeadline(result) {
  const dps = finiteMetric(result?.dps)
  const hps = finiteMetric(result?.hps)
  const healingLeads = hps != null && dps != null && hps > dps
  const primary = healingLeads ? { label: 'HPS', value: hps } : { label: 'DPS', value: dps }
  const both = dps != null && dps > 0 && hps != null && hps > 0
  const secondary = both
    ? healingLeads
      ? { label: 'DPS', value: dps }
      : { label: 'HPS', value: hps }
    : null
  return { primary, secondary }
}

function oomText(seconds) {
  if (typeof seconds !== 'number' || !(seconds > 0)) return ''
  const rounded = Math.round(seconds * 10) / 10
  if (rounded <= 0) return ''
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
  return `${text} sec OOM`
}

function simDetailParts(result) {
  if (!result) return []
  const parts = []
  if (finiteMetric(result.dpsError) != null) {
    parts.push(`±${Math.round(result.dpsError).toLocaleString('en-US')}`)
  }
  if (finiteMetric(result.iterations) != null) {
    parts.push(`${Math.round(result.iterations).toLocaleString('en-US')} iterations`)
  }
  const fight = fightLengthText(result.fightLength)
  if (fight) parts.push(fight)
  if (typeof result.spec === 'string' && result.spec.trim()) parts.push(result.spec.trim())
  if (result.engine === 'wowsims' && result.engineVersion) {
    parts.push(`wowsims ${result.engineVersion}`)
  } else if (result.simcVersion) {
    parts.push(`simc ${result.simcVersion}`)
  }
  const oom = oomText(result.secondsOom)
  if (oom) parts.push(oom)
  return parts
}

function abilityRate(row) {
  if (finiteMetric(row?.hps) != null) return { kind: 'HPS', value: row.hps }
  if (finiteMetric(row?.dps) != null) return { kind: 'DPS', value: row.dps }
  return null
}

function SimBreakdown({ rows }) {
  if (!Array.isArray(rows) || rows.length === 0) return null
  return (
    <ul className="sim-breakdown">
      {rows.map((row, index) => {
        const rate = abilityRate(row)
        const percent = finiteMetric(row?.percent) ?? 0
        const width = Math.max(0, Math.min(100, percent))
        return (
          <li key={`${row?.name ?? 'ability'}-${index}`}>
            <span className="sim-ability">{row?.name}</span>
            <span className="sim-ability-rate">
              {rate ? `${metricText(rate.value)} ${rate.kind}` : ''}
            </span>
            <span className="sim-ability-pct">{percent}%</span>
            <span className="sim-ability-bar" aria-hidden="true">
              <span style={{ width: `${width}%` }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function simStatusText(view) {
  if (view.status === 'queued') {
    return view.queuePosition != null ? `Queued (position ${view.queuePosition})` : 'Queued'
  }
  const stage = view.stage || 'Simulating'
  const percent = Math.max(0, Math.min(100, Math.round(view.progress || 0)))
  return `Sim in progress: ${stage} ${percent}%`
}

export function characterKey(character, game) {
  if (!character) return ''
  return `${game}|${character.region ?? ''}|${character.realm ?? ''}|${character.name ?? ''}`
}

function cleanText(value) {
  if (typeof value !== 'string') return ''
  return value
    .replace(/\|A:[^|]*\|a/g, '')
    .replace(/\|cn[^:]*:/g, '')
    .replace(/\|c[0-9a-fA-F]{6,8}/g, '')
    .replace(/\|r/g, '')
    .replace(/[^\S\n]+/g, ' ')
    .trim()
}

function integerOrNull(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.round(value)
}

function listOrNone(value) {
  if (Array.isArray(value)) {
    const parts = []
    for (const entry of value) {
      if (parts.length >= 4) break
      const text = cleanText(entry)
        || cleanText(entry?.display_string)
        || cleanText(entry?.name)
        || cleanText(entry?.gem)
      if (text) parts.push(text)
    }
    return parts.length > 0 ? parts : 'none'
  }
  if (typeof value !== 'string') return 'none'
  const lines = value.split(/\n+/).map((line) => cleanText(line)).filter(Boolean)
  return lines.length > 0 ? lines.slice(0, 4) : 'none'
}

function itemEnchants(item) {
  if (item?.enchants != null) return listOrNone(item.enchants)
  if (item?.tooltip?.enchant != null) return listOrNone(item.tooltip.enchant)
  if (item?.enchantments != null) return listOrNone(item.enchantments)
  if (item?.enchant != null) return listOrNone(item.enchant)
  return 'none'
}

function itemGems(item) {
  if (item?.gems != null) return listOrNone(item.gems)
  if (Array.isArray(item?.tooltip?.sockets)) {
    return listOrNone(item.tooltip.sockets.map((socket) => socket?.gem || ''))
  }
  if (item?.sockets != null) return listOrNone(item.sockets)
  return 'none'
}

const equippedSlots = [...leftSlots, ...rightSlots, ...weaponSlots].map(([key]) => key)

function displayedStatMap(stats) {
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return null
  const map = {}
  function add(label, value) {
    if (Object.keys(map).length >= 16) return
    const key = cleanText(label)
    if (!key || Object.hasOwn(map, key) || value == null || value === '') return
    map[key] = value
  }
  if (stats.primary && typeof stats.primary === 'object') {
    const amount = stats.primary.value
    if (typeof amount === 'number' && Number.isFinite(amount)) {
      add(stats.primary.name, amount.toLocaleString('en-US'))
    }
  }
  for (const field of STAT_FIELDS) {
    if (field.key === 'primary' || stats[field.key] == null) continue
    const raw = stats[field.key]
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      add(field.label, field.percent ? `${raw}%` : raw.toLocaleString('en-US'))
    } else if (typeof raw === 'string') {
      add(field.label, raw)
    }
  }
  return Object.keys(map).length > 0 ? map : null
}

function simContext(result) {
  if (!result || typeof result !== 'object') return null
  const sim = {}
  if (typeof result.dps === 'number' && Number.isFinite(result.dps) && result.dps >= 0) {
    sim.dps = result.dps
  }
  const fightStyle = cleanText(result.fightStyle)
  if (fightStyle) sim.fightStyle = fightStyle
  const duration = typeof result.duration === 'number' || typeof result.duration === 'string'
    ? result.duration
    : result.fightLength
  if (typeof duration === 'number' && Number.isFinite(duration) && duration >= 1) {
    sim.duration = duration
  } else if (typeof duration === 'string' && duration.trim()) {
    sim.duration = duration.trim()
  }
  if (typeof result.targets === 'number' && Number.isInteger(result.targets) && result.targets >= 1) {
    sim.targets = result.targets
  }
  return Object.keys(sim).length > 0 ? sim : null
}

export function buildCharacterContext(character, game, simResult) {
  if (!character || typeof character !== 'object') return null
  const context = {}
  const name = cleanText(character.name)
  const realm = cleanText(character.realm)
  const region = cleanText(character.region).toLowerCase()
  const world = character.game === 'midnight' || character.game === 'forever' ? character.game : game
  const className = cleanText(character.class)
  const specName = cleanText(character.activeSpec)
  const race = cleanText(character.race)
  const level = integerOrNull(character.level)
  const itemLevel = integerOrNull(character.averageItemLevel)
  if (name) context.name = name
  if (realm) context.realm = realm
  if (region === 'us' || region === 'eu') context.region = region
  if (world === 'midnight' || world === 'forever') context.game = world
  if (level != null && level >= 1) context.level = level
  if (className) context.className = className
  if (specName) context.specName = specName
  if (race) context.race = race
  if (itemLevel != null && itemLevel >= 1) context.itemLevel = itemLevel

  const stats = displayedStatMap(character.stats)
  if (stats) context.stats = stats

  const items = character.items
  if (items && typeof items === 'object' && !Array.isArray(items)) {
    const equipped = []
    const keys = [...equippedSlots, ...Object.keys(items).filter((key) => !equippedSlots.includes(key))]
    for (const slot of keys) {
      if (equipped.length >= 20) break
      const item = items[slot]
      if (!item || typeof item !== 'object') continue
      const itemName = cleanText(item.name)
      if (!itemName) continue
      const row = {
        slot,
        name: itemName,
        enchants: itemEnchants(item),
        gems: itemGems(item),
      }
      const pieceLevel = integerOrNull(item.itemLevel)
      const quality = cleanText(item.quality)
      if (pieceLevel != null && pieceLevel >= 1) row.itemLevel = pieceLevel
      if (quality) row.quality = quality
      equipped.push(row)
    }
    if (equipped.length > 0) context.equipped = equipped
  }

  const sim = simContext(simResult)
  if (sim) context.sim = sim
  return Object.keys(context).length > 0 ? context : null
}

function dpsValue(result) {
  return finiteMetric(result?.dps)
}

function dpsLabel(view) {
  const value = view?.phase === 'done' ? dpsValue(view.result) : null
  if (value != null) return Math.round(value).toLocaleString('en-US')
  if (view?.phase === 'running') return '...'
  if (view?.phase === 'error') return 'Failed'
  return 'Not run'
}

function deltaReadout(baseline, swapped) {
  if (baseline?.phase !== 'done' || swapped?.phase !== 'done') return null
  const base = dpsValue(baseline.result)
  const next = dpsValue(swapped.result)
  if (base == null || next == null) return null
  const rounded = Math.round(next - base)
  const shown = Object.is(rounded, -0) ? 0 : rounded
  const sign = shown > 0 ? '+' : ''
  let text = `${sign}${shown.toLocaleString('en-US')} DPS`
  if (base > 0) {
    const pct = ((next - base) / base) * 100
    const pctShown = Object.is(Math.round(pct * 10) / 10, -0) ? 0 : Math.round(pct * 10) / 10
    const pctSign = pctShown > 0 ? '+' : ''
    text = `${text} (${pctSign}${pctShown.toFixed(1)}%)`
  }
  const tone = shown > 0 ? 'is-up' : shown < 0 ? 'is-down' : 'is-flat'
  return { text, tone }
}

function swapBody(swap) {
  if (!swap || !Number.isInteger(swap.itemId) || swap.itemId <= 0) return null
  const body = { slot: swap.slot, itemId: swap.itemId }
  if (Number.isInteger(swap.itemLevel) && swap.itemLevel >= 1 && swap.itemLevel <= 1000) {
    body.itemLevel = swap.itemLevel
  }
  if (Object.hasOwn(swap, 'enchantId') && swap.enchantId !== undefined) {
    body.enchantId = swap.enchantId
  }
  return body
}

function swapsBody(swaps) {
  if (!Array.isArray(swaps)) return []
  return swaps
    .map(swapBody)
    .filter(Boolean)
    .sort((left, right) => left.slot.localeCompare(right.slot, 'en'))
}

function swapSignature(swaps) {
  return swapsBody(swaps)
    .map((swap) => {
      const enchant = Object.hasOwn(swap, 'enchantId')
        ? `:${swap.enchantId == null ? 'none' : swap.enchantId}`
        : ''
      return `${swap.slot}:${swap.itemId}:${swap.itemLevel ?? ''}${enchant}`
    })
    .join('|')
}

function SimPanel({ character, game, onSimResult, swaps, onClearSwap }) {
  const [baseline, setBaseline] = useState(emptySim)
  const [swapped, setSwapped] = useState(emptySim)
  const [job, setJob] = useState(null)
  const runRef = useRef(0)
  const startedRef = useRef(0)
  const postAbortRef = useRef(null)
  const pollAbortRef = useRef(null)
  const onSimResultRef = useRef(onSimResult)
  const startJobRef = useRef(null)
  const swapRef = useRef(swaps)
  const baselineRef = useRef(baseline)
  const jobRef = useRef(job)
  const chainStartedRef = useRef(false)
  const busyRef = useRef(false)
  const identity = characterKey(character, game)
  const seenSwapRef = useRef(swapSignature(swaps))
  const seenIdentityRef = useRef(identity)
  onSimResultRef.current = onSimResult
  swapRef.current = swaps
  baselineRef.current = baseline
  jobRef.current = job

  const swapKey = swapSignature(swaps)

  useEffect(() => {
    setBaseline(emptySim)
    setSwapped(emptySim)
    setJob(null)
    chainStartedRef.current = false
    onSimResultRef.current?.(identity, null)
    return () => {
      runRef.current += 1
      postAbortRef.current?.abort()
      pollAbortRef.current?.abort()
    }
  }, [identity])

  useEffect(() => {
    const identityChanged = seenIdentityRef.current !== identity
    seenIdentityRef.current = identity
    if (seenSwapRef.current === swapKey) return
    seenSwapRef.current = swapKey
    setSwapped(emptySim)
    chainStartedRef.current = false
    if (jobRef.current?.kind === 'swap') {
      runRef.current += 1
      postAbortRef.current?.abort()
      pollAbortRef.current?.abort()
      setJob(null)
    }
    if (!identityChanged && !swapKey && baselineRef.current.phase === 'done') {
      onSimResultRef.current?.(identity, baselineRef.current.result)
    }
  }, [swapKey, identity])

  useEffect(() => {
    if (!job?.id || job.identity !== identity) return undefined
    const token = runRef.current
    const controller = new AbortController()
    pollAbortRef.current = controller
    const apply = job.kind === 'swap' ? setSwapped : setBaseline
    let ignore = false
    let polling = false

    async function poll() {
      if (ignore || polling || runRef.current !== token) return
      if (Date.now() - startedRef.current >= simTimeoutMs) {
        apply({ ...emptySim, phase: 'error', error: 'Sim timed out, try again' })
        setJob(null)
        return
      }
      polling = true
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/sim/${encodeURIComponent(job.id)}`, {
          signal: controller.signal,
        })
        const data = await res.json().catch(() => null)
        if (ignore || runRef.current !== token) return
        if (!res.ok) {
          apply({ ...emptySim, phase: 'error', error: data?.error || 'Sim failed' })
          setJob(null)
          return
        }
        if (data?.status === 'done') {
          const result = data.result ?? null
          apply({ ...emptySim, phase: 'done', status: 'done', progress: 100, result })
          setJob(null)
          if (job.chain && swapsBody(swapRef.current).length > 0 && !chainStartedRef.current) {
            chainStartedRef.current = true
            void startJobRef.current?.('swap', token, false)
            return
          }
          onSimResultRef.current?.(identity, result)
          return
        }
        if (data?.status === 'error') {
          apply({ ...emptySim, phase: 'error', error: data?.error || 'Sim failed' })
          setJob(null)
          return
        }
        apply({
          phase: 'running',
          status: data?.status === 'queued' ? 'queued' : 'running',
          stage: typeof data?.stage === 'string' ? data.stage : '',
          progress: typeof data?.progress === 'number' ? data.progress : 0,
          queuePosition: typeof data?.queuePosition === 'number' ? data.queuePosition : null,
          result: null,
          error: '',
        })
      } catch (error) {
        if (ignore || error?.name === 'AbortError' || runRef.current !== token) return
        apply({ ...emptySim, phase: 'error', error: 'Sim failed' })
        setJob(null)
      } finally {
        polling = false
      }
    }

    poll()
    const timer = setInterval(poll, 1000)
    return () => {
      ignore = true
      clearInterval(timer)
      controller.abort()
    }
  }, [job, identity])

  async function startJob(kind, token, chain) {
    if (runRef.current !== token) return
    if (kind === 'swap' && swapsBody(swapRef.current).length === 0) {
      if (baselineRef.current.phase === 'done') {
        onSimResultRef.current?.(identity, baselineRef.current.result)
      }
      return
    }
    const apply = kind === 'swap' ? setSwapped : setBaseline
    if (kind === 'baseline') {
      chainStartedRef.current = false
      setSwapped(emptySim)
      onSimResultRef.current?.(identity, null)
    }
    apply({ ...emptySim, phase: 'running', status: 'queued' })
    postAbortRef.current?.abort()
    const controller = new AbortController()
    postAbortRef.current = controller
    startedRef.current = Date.now()
    const body = {
      region: character.region ?? '',
      name: character.name ?? '',
      game,
      ...(game === 'midnight' ? { realm: character.realm ?? '' } : {}),
    }
    if (kind === 'swap') body.swaps = swapsBody(swapRef.current)

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/sim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        signal: controller.signal,
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => null)
      if (runRef.current !== token) return
      if (Date.now() - startedRef.current >= simTimeoutMs) {
        apply({ ...emptySim, phase: 'error', error: 'Sim timed out, try again' })
        return
      }
      if (res.status === 429) {
        apply({ ...emptySim, phase: 'error', error: 'Sim queue is full, try again shortly' })
        return
      }
      if (!res.ok || !data?.jobId) {
        apply({ ...emptySim, phase: 'error', error: data?.error || 'Sim failed' })
        return
      }
      setJob({ id: data.jobId, kind, chain: Boolean(chain), identity })
    } catch (error) {
      if (runRef.current !== token || error?.name === 'AbortError') return
      apply({ ...emptySim, phase: 'error', error: 'Sim failed' })
    }
  }

  startJobRef.current = startJob

  function onRun() {
    if (busyRef.current || baseline.phase === 'running' || swapped.phase === 'running') return
    if (game !== 'midnight' && game !== 'forever') return
    const token = ++runRef.current
    postAbortRef.current?.abort()
    pollAbortRef.current?.abort()
    busyRef.current = true
    const activeSwaps = swapsBody(swaps)
    const compare = activeSwaps.length > 0 && baseline.phase !== 'done'
    const kind = activeSwaps.length > 0 && baseline.phase === 'done' ? 'swap' : 'baseline'
    void startJob(kind, token, compare).finally(() => {
      busyRef.current = false
    })
  }

  const running = baseline.phase === 'running' || swapped.phase === 'running'
  const runningView = swapped.phase === 'running' ? swapped : baseline.phase === 'running' ? baseline : null
  const swapCount = swapsBody(swaps).length
  const hasSwap = swapCount > 0
  const swappedLabel = swapCount > 1 ? `Swapped (${swapCount} items)` : 'Swapped'
  const clearLabel = swapCount > 1 ? 'Clear All Swaps' : 'Clear Swap'
  let label = 'Run Sim'
  if (running) label = 'Simulating...'
  else if (hasSwap && baseline.phase !== 'done') {
    label = baseline.phase === 'error' ? 'Retry Baseline & Compare' : 'Run Baseline & Compare'
  } else if (hasSwap && swapped.phase === 'done') label = 'Re-sim Swap'
  else if (hasSwap && swapped.phase === 'error') label = 'Retry Swap'
  else if (hasSwap) label = 'Sim Swap'
  else if (baseline.phase === 'done') label = 'RE-SIM'
  else if (baseline.phase === 'error') label = 'RETRY'
  const display = swapped.phase === 'done' ? swapped : baseline
  const done = display.phase === 'done'
  const headline = simHeadline(done ? display.result : null)
  const detail = done ? simDetailParts(display.result) : []
  const breakdown = done && Array.isArray(display.result?.breakdown) ? display.result.breakdown : []
  const errorText = !running && swapped.phase === 'error'
    ? swapped.error
    : !running && baseline.phase === 'error' && swapped.phase !== 'done'
      ? baseline.error
      : ''
  const progress = Math.max(0, Math.min(100, Math.round(runningView?.progress || 0)))
  const statusLabel = !runningView
    ? ''
    : runningView === baseline && hasSwap
      ? `Running baseline · ${simStatusText(baseline)}`
      : runningView === swapped
        ? `Simulating swap · ${simStatusText(swapped)}`
        : simStatusText(runningView)
  const delta = deltaReadout(baseline, swapped)

  return (
    <aside className={hasSwap ? 'sim-panel is-swap' : 'sim-panel'} aria-label="Sim">
      <button
        type="button"
        className="sim-run"
        disabled={running}
        aria-busy={running ? true : undefined}
        onClick={onRun}
      >
        {label}
      </button>
      {hasSwap && (
        <div className="sim-compare">
          <p className="sim-compare-row">
            <span>Baseline</span>
            <strong>{dpsLabel(baseline)}</strong>
          </p>
          <p className="sim-compare-row">
            <span>{swappedLabel}</span>
            <strong>{dpsLabel(swapped)}</strong>
          </p>
          {delta && <p className={`sim-delta ${delta.tone}`}>{delta.text}</p>}
          <button type="button" className="sim-clear" onClick={onClearSwap}>
            {clearLabel}
          </button>
        </div>
      )}
      <div className="sim-status" aria-live="polite">
        {runningView ? (
          <>
            <div
              className="sim-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label={statusLabel}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="sim-stage">{statusLabel}</p>
          </>
        ) : errorText ? (
          <p className="sim-error">{errorText}</p>
        ) : (
          <>
            <div className="sim-metrics">
              <p className="sim-dps">
                <span>{headline.primary.label}</span>
                <strong>{metricText(headline.primary.value)}</strong>
              </p>
              {headline.secondary && (
                <p className="sim-dps is-beside">
                  <span>{headline.secondary.label}</span>
                  <strong>{metricText(headline.secondary.value)}</strong>
                </p>
              )}
            </div>
            <p className="sim-detail">
              {detail.length > 0
                ? detail.map((part, index) => (
                  <span key={part}>{index > 0 ? ` · ${part}` : part}</span>
                ))
                : '\u00a0'}
            </p>
            <SimBreakdown rows={breakdown} />
            {done && display.result?.engine === 'wowsims' && (
              <a
                className="sim-credit"
                href="https://github.com/wowsims/forever"
                target="_blank"
                rel="noopener noreferrer"
              >
                Powered by wowsims
              </a>
            )}
          </>
        )}
      </div>
    </aside>
  )
}

function visibleStats(stats) {
  return STAT_FIELDS.flatMap((field) => {
    if (field.key === 'primary') {
      if (!stats.primary) return []
      return [{ label: stats.primary.name, value: formatNumber(stats.primary.value) }]
    }
    if (stats[field.key] == null) return []
    const value = field.percent ? `${stats[field.key]}%` : formatNumber(stats[field.key])
    return [{ label: field.label, value }]
  })
}

function RuneCircle() {
  const ticks = Array.from({ length: 16 }, (_, index) => {
    const angle = (index / 16) * Math.PI * 2
    const inner = index % 4 === 0 ? 70 : 78
    return (
      <line
        key={index}
        x1={100 + Math.cos(angle) * inner}
        y1={100 + Math.sin(angle) * inner}
        x2={100 + Math.cos(angle) * 92}
        y2={100 + Math.sin(angle) * 92}
        stroke="currentColor"
        strokeWidth={index % 4 === 0 ? 1.4 : 0.8}
      />
    )
  })

  return (
    <svg className="rune-ring" viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeWidth="0.6" />
      <circle cx="100" cy="100" r="78" fill="none" stroke="currentColor" strokeWidth="1.15" />
      <circle
        cx="100"
        cy="100"
        r="64"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeDasharray="1.4 5.2"
      />
      <circle cx="100" cy="100" r="48" fill="none" stroke="currentColor" strokeWidth="0.45" />
      {ticks}
      <path d="M100 22l2.4 5.4 5.4 2.4-5.4 2.4L100 38l-2.4-5.4-5.4-2.4 5.4-2.4z" fill="currentColor" />
      <path d="M100 162l2.4 5.4 5.4 2.4-5.4 2.4-2.4 5.4-2.4-5.4-5.4-2.4 5.4-2.4z" fill="currentColor" />
      <path d="M22 100l5.4-2.4 2.4-5.4 2.4 5.4 5.4 2.4-5.4 2.4-2.4 5.4-2.4-5.4z" fill="currentColor" />
      <path d="M162 100l5.4-2.4 2.4-5.4 2.4 5.4 5.4 2.4-5.4 2.4-2.4 5.4-2.4-5.4z" fill="currentColor" />
    </svg>
  )
}

function CharacterSheet({ character, note, game, onSimResult }) {
  const [swapsBySlot, setSwapsBySlot] = useState({})
  const [swapOwner, setSwapOwner] = useState('')
  const [pickerSlot, setPickerSlot] = useState(null)
  const [pickerOwner, setPickerOwner] = useState('')
  const sheetKey = characterKey(character, game)
  const sheetKeyRef = useRef(sheetKey)
  const previewAbortRef = useRef(new Map())
  sheetKeyRef.current = sheetKey
  const activeSwaps = swapOwner === sheetKey ? swapsBySlot : {}
  const openSlot = pickerOwner === sheetKey ? pickerSlot : null

  useEffect(() => {
    const controllers = previewAbortRef.current
    return () => {
      for (const controller of controllers.values()) controller.abort()
      controllers.clear()
    }
  }, [sheetKey])

  useEffect(() => {
    if (game !== 'midnight' || swapOwner !== sheetKey) return undefined
    for (const swap of Object.values(swapsBySlot)) {
      if (swap?.statsScaled === false && swap?.previewStatus === 'loading' && !previewAbortRef.current.has(swap.slot)) {
        loadScaledPreview(swap, sheetKey)
      }
    }
    return undefined
  }, [game, sheetKey, swapOwner, swapsBySlot])

  function stopPreview(slot) {
    const controller = previewAbortRef.current.get(slot)
    controller?.abort()
    previewAbortRef.current.delete(slot)
  }

  function applyPreview(ownerKey, slot, itemId, itemLevel, update) {
    if (sheetKeyRef.current !== ownerKey) return
    setSwapsBySlot((current) => {
      const existing = current[slot]
      if (!existing || existing.itemId !== itemId || existing.itemLevel !== itemLevel) return current
      return { ...current, [slot]: update(existing) }
    })
  }

  function loadScaledPreview(next, ownerKey) {
    const { slot, itemId, itemLevel } = next
    if (!Number.isInteger(itemId) || itemId <= 0 || !Number.isInteger(itemLevel)) {
      applyPreview(ownerKey, slot, itemId, itemLevel, (existing) => ({
        ...existing,
        armor: null,
        stats: swapStatNames(existing.stats),
        statsScaled: false,
        previewStatus: 'fallback',
      }))
      return
    }
    stopPreview(slot)
    const controller = new AbortController()
    previewAbortRef.current.set(slot, controller)
    const className = typeof character?.class === 'string' ? character.class.trim() : ''
    const specName = typeof character?.spec === 'string' && character.spec.trim()
      ? character.spec.trim()
      : typeof character?.activeSpec === 'string' ? character.activeSpec.trim() : ''
    let url = `${import.meta.env.VITE_API_URL}/api/items/preview?game=midnight&itemId=${itemId}&itemLevel=${itemLevel}&slot=${encodeURIComponent(slot)}`
    if (className && specName) {
      url += `&class=${encodeURIComponent(className)}&spec=${encodeURIComponent(specName)}`
    }
    fetch(url, { credentials: 'include', signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null)
        if (controller.signal.aborted || sheetKeyRef.current !== ownerKey) return
        if (!res.ok || data?.statsScaled !== true) {
          applyPreview(ownerKey, slot, itemId, itemLevel, (existing) => ({
            ...existing,
            armor: null,
            stats: swapStatNames(data?.stats?.length ? data.stats : existing.stats),
            statsScaled: false,
            previewStatus: 'fallback',
          }))
          return
        }
        applyPreview(ownerKey, slot, itemId, itemLevel, (existing) => ({
          ...existing,
          stats: Array.isArray(data.stats) ? data.stats : [],
          armor: typeof data.armor === 'number' && Number.isFinite(data.armor) ? data.armor : null,
          statsScaled: true,
          previewStatus: 'ready',
        }))
      })
      .catch((error) => {
        if (error?.name === 'AbortError' || controller.signal.aborted) return
        applyPreview(ownerKey, slot, itemId, itemLevel, (existing) => ({
          ...existing,
          armor: null,
          stats: swapStatNames(existing.stats),
          statsScaled: false,
          previewStatus: 'fallback',
        }))
      })
  }

  function chooseSwap(next) {
    if (!next?.slot) return
    stopPreview(next.slot)
    const needsPreview = game === 'midnight' && next.statsScaled !== true
    const stored = needsPreview
      ? {
        ...next,
        armor: null,
        stats: swapStatNames(next.stats),
        statsScaled: false,
        previewStatus: 'loading',
      }
      : next
    setSwapsBySlot((current) => {
      const base = swapOwner === sheetKey ? current : {}
      return { ...base, [next.slot]: stored }
    })
    setSwapOwner(sheetKey)
    setPickerSlot(null)
  }

  function clearSlot(slot) {
    stopPreview(slot)
    setSwapsBySlot((current) => {
      if (swapOwner !== sheetKey || !Object.hasOwn(current, slot)) return current
      const next = { ...current }
      delete next[slot]
      return next
    })
  }

  function clearAllSwaps() {
    for (const controller of previewAbortRef.current.values()) controller.abort()
    previewAbortRef.current.clear()
    setSwapsBySlot({})
  }

  function openPicker(slot) {
    setPickerSlot(slot)
    setPickerOwner(sheetKey)
  }

  if (!character) {
    return (
      <section className="sheet ornate" aria-label="Character sheet">
        <FrameFiligree />
        {note && <p className="sheet-note">{note}</p>}
      </section>
    )
  }

  const stats = character.stats ?? {}
  const items = character.items ?? {}
  const specs = character.specs ?? []
  const meta = [
    `Level ${character.level}`,
    character.race,
    character.class,
    character.activeSpec,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <section className="sheet ornate" aria-label="Character sheet">
      <FrameFiligree />
      <div className="sheet-top">
        <div className="sheet-identity">
          {character.sampleLabel && <p className="sheet-sample">{character.sampleLabel}</p>}
          {note && <p className="sheet-note">{note}</p>}
          <h2>{character.name}</h2>
          <p className="sheet-meta">{meta}</p>
        </div>
        <div className="sheet-actions">
          {character.averageItemLevel != null && (
            <p className="ilvl-gem" aria-label={`Item level ${character.averageItemLevel}`}>
              <span className="ilvl-gem-face">
                <span>ilvl</span>
                <strong>{character.averageItemLevel}</strong>
              </span>
            </p>
          )}
          <SimPanel
            character={character}
            game={game}
            onSimResult={onSimResult}
            swaps={Object.values(activeSwaps)}
            onClearSwap={clearAllSwaps}
          />
        </div>
      </div>

      <div className="sheet-gear">
        <div className="gear-col is-left">
          {leftSlots.map(([key, label]) => (
            <GearSlot
              key={key}
              label={label}
              item={items[key]}
              swap={activeSwaps[key] ?? null}
              onOpen={() => openPicker(key)}
              onReset={() => clearSlot(key)}
            />
          ))}
        </div>
        <div className={character.renderUrl ? 'sheet-model has-render' : 'sheet-model'}>
          <div className="stage-aura" aria-hidden="true" />
          <RuneCircle />
          <div className="stage-shadow" aria-hidden="true" />
          {character.renderUrl ? (
            <img
              className="sheet-render"
              src={character.renderUrl}
              alt={`${character.name} character render`}
            />
          ) : (
            <span className="stage-placeholder">Character</span>
          )}
        </div>
        <div className="gear-col is-right">
          {rightSlots.map(([key, label]) => (
            <GearSlot
              key={key}
              label={label}
              item={items[key]}
              swap={activeSwaps[key] ?? null}
              onOpen={() => openPicker(key)}
              onReset={() => clearSlot(key)}
            />
          ))}
        </div>
        <div className="sheet-weapons">
          {(game === 'forever' ? [...weaponSlots, ['ranged', 'Ranged']] : weaponSlots).map(([key, label]) => (
            <GearSlot
              key={key}
              label={label}
              item={items[key]}
              allowEmpty={key === 'ranged'}
              swap={activeSwaps[key] ?? null}
              onOpen={() => openPicker(key)}
              onReset={() => clearSlot(key)}
            />
          ))}
        </div>
      </div>
      <GearSwap
        open={Boolean(openSlot)}
        slot={openSlot || ''}
        slotLabel={[...leftSlots, ...rightSlots, ...weaponSlots, ['ranged', 'Ranged']]
          .find(([key]) => key === openSlot)?.[1] || 'Gear'}
        character={character}
        game={game}
        onClose={() => setPickerSlot(null)}
        onSelect={chooseSwap}
      />

      <ul className="sheet-stats">
        {visibleStats(stats).map((stat) => (
          <li key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </li>
        ))}
      </ul>

      <div className="sheet-specs">
        {specs.map((spec) => {
          const active = spec === character.activeSpec
          return (
            <article
              key={spec}
              className={active ? 'spec-card is-active' : 'spec-card'}
              aria-current={active ? 'true' : undefined}
            >
              <p>{spec}</p>
              {active && <p>Active</p>}
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default CharacterSheet
