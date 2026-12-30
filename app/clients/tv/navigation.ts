// The menu stays interactive throughout. Animate only the destination, never the timer.
let from: { box: DOMRect; at: number; game?: string } | null = null
export function rememberTile(tile: HTMLElement) {
  const art = tile.querySelector('.art img,.art svg')
  if (art) from = { box: art.getBoundingClientRect(), at: performance.now(), game: tile.dataset.game }
}
function quiet(root: HTMLElement) {
  return (
    root.closest('.tv-frame')?.getAttribute('data-motion') === 'still' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
export function installTilt(root: HTMLElement) {
  let last: HTMLElement | null = null
  function clear() {
    last?.style.removeProperty('--dx')
    last?.style.removeProperty('--dy')
    last = null
  }
  root.addEventListener('pointermove', (ev) => {
    const tile = (ev.target as HTMLElement).closest<HTMLElement>('.tile')
    if (last !== tile) clear()
    if (!tile || quiet(root) || ev.pointerType === 'touch') return
    last = tile
    const box = tile.getBoundingClientRect()
    tile.style.setProperty('--dx', String((ev.clientX - box.left) / box.width - 0.5))
    tile.style.setProperty('--dy', String((ev.clientY - box.top) / box.height - 0.5))
  })
  root.addEventListener('pointerleave', clear)
}
export function navigate(root: HTMLElement, origin?: string, emblem?: DOMRect) {
  const prev = from
  from = null
  const view = root.dataset.surface
  if (quiet(root) || !root.animate || view === 'play' || root.dataset.freeze === 'yes') return
  const ease = 'cubic-bezier(.17,.8,.25,1)'
  if (view === 'tutorial') {
    const icon = root.querySelector<HTMLElement>('.tutorial .lesson-body img')
    if (icon && emblem?.height) {
      const rect = icon.getBoundingClientRect()
      const dx = emblem.x + emblem.width / 2 - rect.x - rect.width / 2
      const dy = emblem.y + emblem.height / 2 - rect.y - rect.height / 2
      icon.animate(
        [
          {
            transform:
              'translate(' + dx + 'px,' + dy + 'px) scale(' + emblem.height / rect.height + ') rotate(9deg)',
          },
          { transform: 'none' },
        ],
        { duration: 480, easing: ease },
      )
    }
    return
  }
  const pressed = prev && performance.now() - prev.at < 1600 ? prev : null
  const items = root.querySelectorAll<HTMLElement>(
    '.tile, .waiting>.guide-sheet,.guide-page>nav,.guide-page>.guide-sheet',
  )
  const first = pressed?.box
  const manyTiles = items.length > 6
  const staggerMs = manyTiles ? 14 : 32
  const durMs = manyTiles ? 240 : 420
  items.forEach((el, i) => {
    const box = el.getBoundingClientRect()
    const gather = first && origin === 'home' && view === 'piazza'
    const dx = gather ? (first.left + first.width / 2 - box.left - box.width / 2) * 0.47 : 0
    const dy = gather ? (first.top + first.height / 2 - box.top - box.height / 2) * 0.5 : box.height * 0.09
    const start = 'translate(' + dx + 'px,' + dy + 'px) scale(' + (gather ? 0.56 : 0.95) + ')'
    el.animate(
      [
        { transform: start, opacity: 0 },
        { opacity: 1, offset: 0.46 },
        { transform: 'translate(0) scale(1.012)', offset: 0.79 },
        { transform: 'none' },
      ],
      { duration: durMs, delay: i * staggerMs, easing: ease, fill: 'backwards' },
    )
  })
  const badge = root.querySelector<HTMLElement>('.room-game')
  if (badge && first && pressed?.game && origin === 'piazza') {
    const rect = badge.getBoundingClientRect()
    const x = first.left + first.width / 2 - rect.left - rect.width / 2,
      y = first.top + first.height / 2 - rect.top - rect.height / 2
    badge.animate(
      [
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + first.height / rect.height + ')' },
        {
          transform:
            'translate(' + x * 0.56 + 'px,' + Math.max(0, y * 0.38 - 25) + 'px) scale(2.4) rotate(-12deg)',
          offset: 0.46,
        },
        { transform: 'none' },
      ],
      { duration: 510, easing: 'cubic-bezier(.33,.04,.16,1)' },
    )
  }
  root.querySelector('.deck-head h1')?.animate(
    [
      { translate: '0 -18%', opacity: 0 },
      { translate: '0 0', opacity: 1 },
    ],
    { duration: 230, easing: ease },
  )
}
