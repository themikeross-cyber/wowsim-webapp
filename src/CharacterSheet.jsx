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

function GearSlot({ label, item }) {
  return (
    <div className="gear-slot">
      <div className="gear-icon" data-quality={item.quality} aria-hidden="true" />
      <div>
        <p className="gear-slot-label">{label}</p>
        <p className="gear-name" data-quality={item.quality}>
          {item.name}
        </p>
        <p className="gear-ilvl">{item.itemLevel}</p>
      </div>
    </div>
  )
}

function formatNumber(value) {
  return value.toLocaleString('en-US')
}

function CharacterSheet({ character }) {
  const { stats } = character

  return (
    <section className="sheet" aria-label="Character sheet">
      <div className="sheet-top">
        <div>
          <p className="sheet-sample">{character.sampleLabel}</p>
          <h2>{character.name}</h2>
          <p>
            Level {character.level} {character.race} {character.class}
          </p>
          <p>
            {character.activeSpec} · Item level {character.averageItemLevel}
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
            <GearSlot key={key} label={label} item={character.items[key]} />
          ))}
        </div>
        <div className="sheet-model">Character</div>
        <div>
          {rightSlots.map(([key, label]) => (
            <GearSlot key={key} label={label} item={character.items[key]} />
          ))}
        </div>
      </div>

      <div className="sheet-weapons">
        {weaponSlots.map(([key, label]) => (
          <GearSlot key={key} label={label} item={character.items[key]} />
        ))}
      </div>

      <ul className="sheet-stats">
        <li>
          <span>Health</span>
          <strong>{formatNumber(stats.health)}</strong>
        </li>
        <li>
          <span>{stats.primary.name}</span>
          <strong>{formatNumber(stats.primary.value)}</strong>
        </li>
        <li>
          <span>Stamina</span>
          <strong>{formatNumber(stats.stamina)}</strong>
        </li>
        <li>
          <span>Crit</span>
          <strong>{stats.crit}%</strong>
        </li>
        <li>
          <span>Haste</span>
          <strong>{stats.haste}%</strong>
        </li>
        <li>
          <span>Mastery</span>
          <strong>{stats.mastery}%</strong>
        </li>
        <li>
          <span>Versatility</span>
          <strong>{stats.versatility}%</strong>
        </li>
      </ul>

      <div className="sheet-specs">
        {character.specs.map((spec) => {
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
