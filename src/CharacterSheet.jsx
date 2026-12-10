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

function GearSlot({ label, item }) {
  if (!item) return null
  const quality = item.quality ? { 'data-quality': item.quality } : {}
  return (
    <div className="gear-slot">
      <div className="gear-icon" {...quality} aria-hidden={item.iconUrl ? undefined : true}>
        {item.iconUrl && <img src={item.iconUrl} alt="" />}
      </div>
      <div>
        <p className="gear-slot-label">{label}</p>
        <p className="gear-name" {...quality}>
          {item.name}
        </p>
        {item.itemLevel != null && <p className="gear-ilvl">{item.itemLevel}</p>}
      </div>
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

function CharacterSheet({ character, note }) {
  if (!character) {
    return (
      <section className="sheet" aria-label="Character sheet">
        {note && <p className="sheet-note">{note}</p>}
      </section>
    )
  }

  const stats = character.stats ?? {}
  const items = character.items ?? {}
  const specs = character.specs ?? []

  return (
    <section className="sheet" aria-label="Character sheet">
      <div className="sheet-top">
        <div>
          {character.sampleLabel && <p className="sheet-sample">{character.sampleLabel}</p>}
          {note && <p className="sheet-note">{note}</p>}
          <h2>{character.name}</h2>
          <p>
            Level {character.level} {character.race} {character.class}
          </p>
          <p>
            {character.activeSpec}
            {character.averageItemLevel != null &&
              ` · Item level ${character.averageItemLevel}`}
          </p>
        </div>
        <aside className="sim-panel" aria-label="Sim">
          <button type="button">Run Sim</button>
          <p className="sim-dps">
            <span>DPS</span>
            <strong>—</strong>
          </p>
        </aside>
      </div>

      <div className="sheet-gear">
        <div>
          {leftSlots.map(([key, label]) => (
            <GearSlot key={key} label={label} item={items[key]} />
          ))}
        </div>
        <div className="sheet-model">
          {character.renderUrl ? (
            <img
              className="sheet-render"
              src={character.renderUrl}
              alt={`${character.name} character render`}
            />
          ) : (
            'Character'
          )}
        </div>
        <div>
          {rightSlots.map(([key, label]) => (
            <GearSlot key={key} label={label} item={items[key]} />
          ))}
        </div>
      </div>

      <div className="sheet-weapons">
        {weaponSlots.map(([key, label]) => (
          <GearSlot key={key} label={label} item={items[key]} />
        ))}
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
