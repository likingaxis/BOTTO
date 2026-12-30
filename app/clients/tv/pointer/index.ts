// SVG fingertip at (16, 3) in the 72 × 84 viewBox.
import './pointer.css'
const icon = new Image()
icon.src = new URL('./hand.svg', import.meta.url).href
const hand = document.createElement('div')
hand.className = 'tv-hand'
hand.setAttribute('aria-hidden', 'true')
hand.append(icon)

icon.decode().then(() => {
  document.body.append(hand)
  let timer = 0
  function reset() {
    clearTimeout(timer)
    document.body.classList.remove('has-hand')
    hand.className = 'tv-hand'
  }
  function move(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return reset()
    const target = e.target instanceof Element ? e.target : null
    if (!target || target.closest('input,textarea,select,[contenteditable=true]')) return reset()
    hand.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`
    document.body.classList.add('has-hand')
    hand.classList.remove('sleep')
    const over = !!target.closest('button:enabled,a[href],[role=button]:not([aria-disabled=true]),label')
    hand.classList.toggle('over', over)
    hand.classList.toggle('down', !!(e.buttons & 1))
    clearTimeout(timer)
    if (!e.buttons) timer = window.setTimeout(() => hand.classList.add('sleep'), 2200)
  }
  for (const type of ['pointermove', 'pointerdown', 'pointerup'] as const)
    window.addEventListener(type, move, {capture:true, passive:true})
  document.documentElement.addEventListener('pointerleave', reset)
  window.addEventListener('pointercancel', reset)
  window.addEventListener('blur', reset)
  window.addEventListener('keydown', reset)
}).catch(() => {})

