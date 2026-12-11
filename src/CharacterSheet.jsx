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

function CharacterSheet({ character, note }) {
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
          <aside className="sim-panel" aria-label="Sim">
            <button type="button">Run Sim</button>
            <p className="sim-dps">
              <span>DPS</span>
              <strong>—</strong>
            </p>
          </aside>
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
