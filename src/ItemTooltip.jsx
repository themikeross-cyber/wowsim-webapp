import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const QUALITY_COLORS = {
  poor: '#9d9d9d',
  common: '#ffffff',
  uncommon: '#1eff00',
  rare: '#0070dd',
  epic: '#a335ee',
  legendary: '#ff8000',
}

const PRIMARY_STATS = new Set(['strength', 'agility', 'intellect', 'stamina', 'spirit'])

const listeners = new Set()

function watchTooltip(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function showTooltip(id) {
  listeners.forEach((listener) => listener(id))
}

function canHover() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function qualityKey(value) {
  const key = String(value || '').trim().toLowerCase()
  return QUALITY_COLORS[key] ? key : ''
}

function qualityColor(value) {
  return QUALITY_COLORS[qualityKey(value)] || '#ffffff'
}

function splitHandedness(subclass) {
  const match = String(subclass || '').match(/^(One-Handed|Two-Handed)\s+(.+)$/i)
  if (!match) return null
  const slot = match[1].toLowerCase().startsWith('two') ? 'Two-Hand' : 'One-Hand'
  return { slot, subclass: match[2] }
}

function cleanMarkup(value) {
  return String(value || '')
    .replace(/\|A:[^|]*\|a/gi, '')
    .replace(/\|c[0-9a-f]{8}/gi, '')
    .replace(/\|r/gi, '')
    .replace(/\|T[^|]*\|t/gi, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

function statText(stat) {
  if (!stat || typeof stat !== 'object') return ''
  if (typeof stat.value === 'string' && stat.value.trim()) return cleanMarkup(stat.value)
  if (typeof stat.value === 'number' && Number.isFinite(stat.value) && stat.name) {
    const sign = stat.value > 0 ? '+' : ''
    return `${sign}${stat.value.toLocaleString('en-US')} ${stat.name}`
  }
  return cleanMarkup(stat.name)
}

function bonusText(bonus) {
  const description = cleanMarkup(bonus?.description)
  if (!description) return ''
  if (/^\(\d+\)/.test(description)) return description
  if (bonus.requiredCount != null && /^set:/i.test(description)) {
    return `(${bonus.requiredCount}) ${description}`
  }
  if (bonus.requiredCount != null) return `(${bonus.requiredCount}) Set: ${description}`
  return description
}

function coinAmount(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.round(value))
  if (typeof value === 'string' && value.trim()) {
    const match = value.replace(/,/g, '').match(/\d+/)
    if (match) return Number(match[0])
  }
  return null
}

function priceParts(sellPrice) {
  if (!sellPrice || typeof sellPrice !== 'object') return []
  const total = coinAmount(sellPrice.value)
  const gold = total != null ? Math.floor(total / 10000) : (coinAmount(sellPrice.gold) ?? 0)
  const silver = total != null ? Math.floor((total % 10000) / 100) : (coinAmount(sellPrice.silver) ?? 0)
  const copper = total != null ? total % 100 : (coinAmount(sellPrice.copper) ?? 0)
  if (!gold && !silver && !copper) return []
  if (gold) return [['gold', gold], ['silver', silver], ['copper', copper]]
  if (silver) return [['silver', silver], ['copper', copper]]
  return [['copper', copper]]
}

function socketColor(type) {
  const name = String(type || '').toLowerCase()
  if (name.includes('red')) return '#c41e3a'
  if (name.includes('yellow')) return '#e6c15a'
  if (name.includes('blue')) return '#0070dd'
  if (name.includes('meta')) return '#a335ee'
  return '#d5d0c8'
}

function focusedInside(node) {
  if (!node) return false
  if (node.matches(':focus-visible')) return true
  return Boolean(node.querySelector(':focus-visible'))
}

function placeOnScreen(left, top, width, height) {
  const pad = 8
  let x = left
  let y = top
  if (x + width > window.innerWidth - pad) x = window.innerWidth - width - pad
  if (y + height > window.innerHeight - pad) y = window.innerHeight - height - pad
  return {
    left: Math.max(pad, x),
    top: Math.max(pad, y),
  }
}

function TooltipBody({ item, slot }) {
  const tip = item.tooltip && typeof item.tooltip === 'object' ? item.tooltip : null
  const name = item.name || ''
  const color = qualityColor(tip?.quality || item.quality)
  const itemLevel = tip?.itemLevel ?? item.itemLevel
  const handed = splitHandedness(tip?.itemSubclass)
  const slotLeft = handed?.slot || (tip ? slot || tip.itemClass : '')
  const slotRight = handed?.subclass || (handed ? '' : tip?.itemSubclass || '')
  const showSlot = Boolean(tip && (slotLeft || slotRight) && slotLeft !== slotRight)
  const damage = tip?.damage
  const hasDamage = damage && typeof damage.min === 'number' && typeof damage.max === 'number'
  const speed = typeof tip?.speed === 'number' ? tip.speed : null
  const dps = typeof tip?.dps === 'number' ? tip.dps : null
  const armor = typeof tip?.armor === 'number' && tip.armor > 0 ? tip.armor : null
  const stats = Array.isArray(tip?.stats) ? tip.stats : []
  const spells = Array.isArray(tip?.spells) ? tip.spells : []
  const sockets = Array.isArray(tip?.sockets) ? tip.sockets : []
  const enchantLines = typeof tip?.enchant === 'string'
    ? tip.enchant.split('\n').map((line) => cleanMarkup(line)).filter(Boolean)
    : []
  const durabilityText = cleanMarkup(tip?.durability)
  const durability = durabilityText
    ? (/durability/i.test(durabilityText) ? durabilityText : `Durability ${durabilityText}`)
    : ''
  const requiredLevel = typeof tip?.requiredLevel === 'number' ? tip.requiredLevel : null
  const set = tip?.set && typeof tip.set === 'object' ? tip.set : null
  const pieces = Array.isArray(set?.pieces) ? set.pieces : []
  const bonuses = Array.isArray(set?.bonuses) ? set.bonuses : []
  const price = priceParts(tip?.sellPrice)

  return (
    <>
      {name && (
        <p className="item-tooltip-name" style={{ color }}>
          {name}
        </p>
      )}
      {itemLevel != null && <p className="tip-gold">Item Level {itemLevel}</p>}
      {tip?.binding && <p>{cleanMarkup(tip.binding)}</p>}
      {showSlot && (
        <p className="tip-split">
          <span>{slotLeft}</span>
          {slotRight && <span>{slotRight}</span>}
        </p>
      )}
      {(hasDamage || speed != null) && (
        <p className="tip-split">
          <span>{hasDamage ? `${damage.min.toLocaleString('en-US')} - ${damage.max.toLocaleString('en-US')} Damage` : ''}</span>
          {speed != null && <span>Speed {speed.toFixed(2)}</span>}
        </p>
      )}
      {dps != null && <p>({Number.isInteger(dps) ? dps : Math.round(dps * 10) / 10} damage per second)</p>}
      {armor != null && <p>{armor.toLocaleString('en-US')} Armor</p>}
      {tip?.scaleNote && <p className="tip-dim">{cleanMarkup(tip.scaleNote)}</p>}
      {stats.map((stat, index) => {
        const text = statText(stat)
        if (!text) return null
        const primary = PRIMARY_STATS.has(String(stat?.name || '').trim().toLowerCase())
        return (
          <p key={`stat-${index}`} className={primary ? 'tip-primary' : 'tip-secondary'}>
            {text}
          </p>
        )
      })}
      {spells.map((spell, index) => {
        const description = cleanMarkup(spell?.description)
        const name = cleanMarkup(spell?.name)
        if (!description && !name) return null
        const labeled = /^(equip|use):/i.test(description)
        return (
          <div key={`spell-${index}`}>
            {name && labeled && <p>{name}</p>}
            <p className="tip-secondary">{description || `Equip: ${name}`}</p>
          </div>
        )
      })}
      {enchantLines.map((line, index) => (
        <p key={`enchant-${index}`} className="tip-secondary">
          {line}
        </p>
      ))}
      {sockets.map((socket, index) => (
        <div key={`socket-${index}`} className="tip-socket">
          {socket?.type && (
            <p className="tip-socket-type">
              <i className="tip-socket-gem" style={{ background: socketColor(socket.type) }} aria-hidden="true" />
              {cleanMarkup(socket.type)}
            </p>
          )}
          {socket?.gem && <p className="tip-socket-detail">{cleanMarkup(socket.gem)}</p>}
          {socket?.effect && <p className="tip-secondary tip-socket-detail">{cleanMarkup(socket.effect)}</p>}
        </div>
      ))}
      {durability && <p>{durability}</p>}
      {requiredLevel != null && <p>Requires Level {requiredLevel}</p>}
      {set?.name && <p className="tip-gold tip-set">{cleanMarkup(set.name)}</p>}
      {pieces.map((piece, index) => (
        piece?.name ? (
          <p key={`piece-${index}`} className={piece.equipped === false ? 'tip-dim' : 'tip-bright'}>
            {cleanMarkup(piece.name)}
          </p>
        ) : null
      ))}
      {bonuses.map((bonus, index) => {
        const text = bonusText(bonus)
        if (!text) return null
        return (
          <p key={`bonus-${index}`} className={bonus?.active ? 'tip-secondary' : 'tip-dim'}>
            {text}
          </p>
        )
      })}
      {price.length > 0 && (
        <p className="tip-price">
          {price.map(([metal, amount]) => (
            <span key={metal} className="tip-price-part">
              {amount.toLocaleString('en-US')}
              <i className={`tip-coin is-${metal}`} aria-hidden="true" />
            </span>
          ))}
        </p>
      )}
    </>
  )
}

export default function ItemTooltip({ item, slot, children, tabIndex = 0 }) {
  const id = useId()
  const tooltipId = `${id}-tooltip`
  const anchorRef = useRef(null)
  const panelRef = useRef(null)
  const pointRef = useRef({ kind: 'cursor', x: 0, y: 0 })
  const reasonRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const [tick, setTick] = useState(0)

  function close() {
    reasonRef.current = null
    setOpen(false)
    setPos(null)
  }

  useEffect(() => watchTooltip((active) => {
    if (active !== id) close()
  }), [id])

  useEffect(() => {
    if (!open) return undefined
    function onKey(event) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      close()
    }
    function onPointerDown(event) {
      if (canHover()) return
      if (anchorRef.current?.contains(event.target)) return
      close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const anchor = anchorRef.current
    if (!panel || !anchor) return
    const width = panel.offsetWidth
    const height = panel.offsetHeight
    const point = pointRef.current
    let left
    let top
    if (point.kind === 'cursor') {
      left = point.x + 16
      top = point.y + 18
      if (left + width > window.innerWidth - 8) left = point.x - width - 16
      if (top + height > window.innerHeight - 8) top = point.y - height - 12
    } else {
      const rect = anchor.getBoundingClientRect()
      left = rect.left
      top = rect.bottom + 8
      if (top + height > window.innerHeight - 8) top = rect.top - height - 8
    }
    const next = placeOnScreen(left, top, width, height)
    setPos((current) => (
      current && current.left === next.left && current.top === next.top ? current : next
    ))
  }, [open, tick, item])

  function openAt(reason, point) {
    reasonRef.current = reason
    pointRef.current = point
    showTooltip(id)
    setOpen(true)
    setTick((value) => value + 1)
  }

  function onPointerEnter(event) {
    if (!canHover() || event.pointerType === 'touch') return
    openAt('hover', { kind: 'cursor', x: event.clientX, y: event.clientY })
  }

  function onPointerMove(event) {
    if (!canHover() || event.pointerType === 'touch') return
    if (reasonRef.current === 'focus') return
    openAt('hover', { kind: 'cursor', x: event.clientX, y: event.clientY })
  }

  function onPointerLeave() {
    if (reasonRef.current !== 'hover') return
    if (focusedInside(anchorRef.current)) {
      openAt('focus', { kind: 'anchor' })
      return
    }
    close()
  }

  function onFocus(event) {
    const focused = event.target instanceof Element ? event.target : null
    if (!focused || !event.currentTarget.contains(focused)) return
    if (!focused.matches(':focus-visible')) return
    openAt('focus', { kind: 'anchor' })
  }

  function onBlur(event) {
    if (reasonRef.current === 'touch') return
    const next = event.relatedTarget
    if (next instanceof Node && anchorRef.current?.contains(next)) return
    close()
  }

  function onClick(event) {
    if (canHover()) return
    event.stopPropagation()
    if (open && reasonRef.current === 'touch') {
      close()
      return
    }
    openAt('touch', { kind: 'anchor' })
  }

  function onKeyDown(event) {
    if (event.key !== 'Escape' || !open) return
    event.preventDefault()
    event.stopPropagation()
    close()
  }

  const border = qualityColor(item?.tooltip?.quality || item?.quality)

  return (
    <>
      <div
        ref={anchorRef}
        className="tip-anchor"
        tabIndex={tabIndex}
        aria-describedby={open ? tooltipId : undefined}
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onFocus={onFocus}
        onBlur={onBlur}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
      {open && createPortal(
        <div
          ref={panelRef}
          id={tooltipId}
          role="tooltip"
          className="item-tooltip"
          data-quality={qualityKey(item?.tooltip?.quality || item?.quality) || undefined}
          style={{
            left: pos?.left ?? 0,
            top: pos?.top ?? 0,
            visibility: pos ? 'visible' : 'hidden',
            borderColor: border,
          }}
        >
          <TooltipBody item={item} slot={slot} />
        </div>,
        document.body,
      )}
    </>
  )
}
