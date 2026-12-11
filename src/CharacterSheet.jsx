import { useEffect, useRef, useState } from 'react'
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

function GearSlot({ label, item }) {
  if (!item) return null
  const quality = item.quality ? { 'data-quality': item.quality } : {}
  return (
    <div className="gear-slot">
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

function SimPanel({ character, game, onSimResult }) {
  const [view, setView] = useState(emptySim)
  const [jobId, setJobId] = useState(null)
  const runRef = useRef(0)
  const startedRef = useRef(0)
  const abortRef = useRef(null)
  const onSimResultRef = useRef(onSimResult)
  const identity = characterKey(character, game)
  onSimResultRef.current = onSimResult

  useEffect(() => {
    setView(emptySim)
    setJobId(null)
    onSimResultRef.current?.(identity, null)
    return () => {
      runRef.current += 1
      abortRef.current?.abort()
    }
  }, [identity])

  useEffect(() => {
    if (!jobId) return undefined
    const token = runRef.current
    const controller = new AbortController()
    abortRef.current = controller
    let ignore = false
    let polling = false

    async function poll() {
      if (ignore || polling || runRef.current !== token) return
      if (Date.now() - startedRef.current >= simTimeoutMs) {
        setView({ ...emptySim, phase: 'error', error: 'Sim timed out, try again' })
        setJobId(null)
        return
      }
      polling = true
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/sim/${encodeURIComponent(jobId)}`, {
          signal: controller.signal,
        })
        const data = await res.json().catch(() => null)
        if (ignore || runRef.current !== token) return
        if (!res.ok) {
          setView({ ...emptySim, phase: 'error', error: data?.error || 'Sim failed' })
          setJobId(null)
          return
        }
        if (data?.status === 'done') {
          const result = data.result ?? null
          setView({ ...emptySim, phase: 'done', status: 'done', progress: 100, result })
          setJobId(null)
          onSimResultRef.current?.(identity, result)
          return
        }
        if (data?.status === 'error') {
          setView({ ...emptySim, phase: 'error', error: data?.error || 'Sim failed' })
          setJobId(null)
          return
        }
        setView({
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
        setView({ ...emptySim, phase: 'error', error: 'Sim failed' })
        setJobId(null)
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
  }, [jobId])

  async function onRun() {
    if (view.phase === 'running') return
    if (game !== 'midnight' && game !== 'forever') return
    const token = ++runRef.current
    onSimResultRef.current?.(identity, null)
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    startedRef.current = Date.now()
    setJobId(null)
    setView({ ...emptySim, phase: 'running', status: 'queued' })

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/sim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        signal: controller.signal,
        body: JSON.stringify({
          region: character.region ?? '',
          name: character.name ?? '',
          game,
          ...(game === 'midnight' ? { realm: character.realm ?? '' } : {}),
        }),
      })
      const data = await res.json().catch(() => null)
      if (runRef.current !== token) return
      if (Date.now() - startedRef.current >= simTimeoutMs) {
        setView({ ...emptySim, phase: 'error', error: 'Sim timed out, try again' })
        return
      }
      if (res.status === 429) {
        setView({ ...emptySim, phase: 'error', error: 'Sim queue is full, try again shortly' })
        return
      }
      if (!res.ok || !data?.jobId) {
        setView({ ...emptySim, phase: 'error', error: data?.error || 'Sim failed' })
        return
      }
      setJobId(data.jobId)
    } catch (error) {
      if (runRef.current !== token || error?.name === 'AbortError') return
      setView({ ...emptySim, phase: 'error', error: 'Sim failed' })
    }
  }

  const running = view.phase === 'running'
  const label = view.phase === 'idle'
    ? 'Run Sim'
    : running
      ? 'Simulating...'
      : view.phase === 'done'
        ? 'RE-SIM'
        : 'RETRY'
  const progress = Math.max(0, Math.min(100, Math.round(view.progress || 0)))
  const done = view.phase === 'done'
  const headline = simHeadline(done ? view.result : null)
  const detail = done ? simDetailParts(view.result) : []
  const breakdown = done && Array.isArray(view.result?.breakdown) ? view.result.breakdown : []

  return (
    <aside className="sim-panel" aria-label="Sim">
      <button
        type="button"
        disabled={running}
        aria-busy={running ? true : undefined}
        onClick={onRun}
      >
        {label}
      </button>
      <div className="sim-status" aria-live="polite">
        {running ? (
          <>
            <div
              className="sim-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label={simStatusText(view)}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="sim-stage">{simStatusText(view)}</p>
          </>
        ) : view.error ? (
          <p className="sim-error">{view.error}</p>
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
            {done && view.result?.engine === 'wowsims' && (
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
          <SimPanel character={character} game={game} onSimResult={onSimResult} />
        </div>
      </div>

      <div className="sheet-gear">
        <div className="gear-col is-left">
          {leftSlots.map(([key, label]) => (
            <GearSlot key={key} label={label} item={items[key]} />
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
            <GearSlot key={key} label={label} item={items[key]} />
          ))}
        </div>
        <div className="sheet-weapons">
          {weaponSlots.map(([key, label]) => (
            <GearSlot key={key} label={label} item={items[key]} />
          ))}
        </div>
      </div>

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
