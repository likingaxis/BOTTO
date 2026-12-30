import './lesson.css'

// Shared original gloved pointing hand SVG approved in T06.5-B2.
export const GLOVE_SVG = `<svg viewBox="0 0 96 114" fill="none">
 <defs>
 <linearGradient id="glove-light" x2=".28" y2="1"><stop stop-color="#fff"/><stop offset=".66" stop-color="#f8fdff"/><stop offset="1" stop-color="#badfee"/></linearGradient>
 </defs>
 <g stroke="#174561" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 <path fill="url(#glove-light)" d="M33 95C29 85 10 69 6 59C2 50 11 44 18 49L28 59V14C28 2 44 2 44 14V40C44 30 60 30 60 41V44C60 35 75 37 75 47V50C76 42 89 44 89 55V65Q89 81 78 96Z"/>
 <path stroke="#92bbce" stroke-width="3" d="M44 40V48M60 44V51M75 50V55M28 59L32 65"/>
 <rect x="28" y="91" width="54" height="18" rx="8" fill="#12c3dc"/>
 <path d="M36 97H71" stroke="#98f5ff" stroke-width="3"/>
 </g></svg>`

// The demo never reads a question or sends an answer. One absolute timeline
// keeps the captions, the phone and the presenter together even after a pause.
const priceSteps = [
  [0, '0,00', 'Quanto chiede il venditore?'],
  [2350, '0,00', 'Scrivi il prezzo sul telefono.'],
  [3100, '1', 'Scrivi il prezzo sul telefono.'],
  [3750, '18', 'Scrivi il prezzo sul telefono.'],
  [4650, '18', 'Poi conferma la stima.'],
  [5500, '18', 'Poi conferma la stima.'],
  [6150, '18', 'Più ti avvicini, più punti fai!'],
  [9000, '18', 'Ora iniziamo il gioco!'],
] as const

export function updateExample(root: HTMLElement, elapsed: number) {
  const stage = root.querySelector<HTMLElement>('.example-stage')
  if (!stage) return
  const index = priceSteps.filter(([ms]) => elapsed >= ms).length - 1
  const step = priceSteps[index]
  if (!step) return
  stage.dataset.beat = elapsed < 1250 ? 'intro' : elapsed >= 9000 ? 'start' : elapsed >= 7950 ? 'ready' : 'demo'
  if (stage.dataset.step === String(index)) return
  stage.dataset.step = String(index)
  stage.dataset.focus = index === 0 ? 'object' : index < 5 ? 'phone' : index === 5 ? 'sent' : 'result'
  stage.querySelector('.example-input')!.textContent = step[1]
  stage.querySelector('.example-caption')!.textContent = step[2]
}

// Measure within the screen so zoom, QR and the tilt of the phone don't move the fingertip.
function pointAtKeys(stage: HTMLElement, elapsed: number, paused: boolean) {
  const hand = stage.querySelector<HTMLElement>('.example-glove')!
  const screen = hand.parentElement!
  if (
    elapsed >= 5500 ||
    stage.closest('[data-motion="still"]') ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    hand.getAnimations().forEach((a) => a.cancel())
    return
  }
  let motion = hand.getAnimations()[0]
  if (!motion) {
    const pose = (ms: number, target: string, scale = 1, opacity = 1) => {
      const key = screen.querySelector<HTMLElement>(target)!
      const x = key.offsetLeft + key.offsetWidth * (target === '.example-confirm' ? 0.86 : 0.5)
      const y = key.offsetTop + key.offsetHeight * 0.52
      return {
        offset: ms / 5500,
        left: (x / screen.clientWidth) * 100 + '%',
        top: (y / screen.clientHeight) * 100 + '%',
        transform: `translate(-37.5%,-6%) rotate(-18deg) scale(${scale})`,
        opacity,
        easing: 'cubic-bezier(.28,.02,.22,1)',
      }
    }
    const first = '.example-keys i:first-child',
      eight = '.example-keys i:nth-child(8)',
      send = '.example-confirm'
    motion = hand.animate(
      [
        pose(0, first, 0.7, 0),
        pose(2440, first, 0.7, 0),
        pose(2850, first),
        pose(3100, first, 0.82),
        pose(3270, first),
        pose(3620, eight),
        pose(3750, eight, 0.82),
        pose(3950, eight),
        pose(4200, eight),
        pose(4650, send),
        pose(4930, send),
        pose(5120, send, 0.8),
        pose(5310, send),
        pose(5500, send, 0.9, 0),
      ],
      { duration: 5500, fill: 'both' },
    )
  }
  motion.currentTime = elapsed
  if (paused) motion.pause()
  else if (motion.playState === 'paused') motion.play()
}

export function priceExample(root: HTMLElement, elapsed: number, paused: boolean, overlay: string) {
  if (!root.querySelector('.example-stage')) {
    delete root.dataset.priceKey
    root.innerHTML = `<section class="example-stage">
 <div class="lesson-cue" role="status"><span>Come si gioca?</span><span>Ora iniziamo il gioco</span><strong>Inizio gioco</strong></div>
 <div class="example-photo">
 <img src="${new URL('../../content/price/media/item-23.jpg', import.meta.url).href}" alt="Annuncio reale, telefono a forma di hamburger">
 <span>Telefono a hamburger</span></div>
 <div class="example-tag"><span>Prezzo</span><strong>?</strong><strong>20 €</strong></div>
 <div class="example-phone">
 <div class="example-screen">
 <div>La tua stima</div>
 <div class="example-field"><span class="example-input"></span> €</div>
 <div class="example-confirm">Conferma stima</div>
 <div class="example-keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map((key) => `<i>${key}</i>`).join('')}</div>

 <div class="example-glove" aria-hidden="true">${GLOVE_SVG}</div>
 <div class="example-receipt"><b>✓</b>Stima ricevuta!</div>
 </div></div>
 <div class="example-diff">Solo 2 € di differenza!</div>
 <div class="example-caption" role="status"></div>
 </section><div class="example-tools"></div>`
  }
  root.querySelector('.example-tools')!.innerHTML =
    (paused ? '<span class="example-pause">In pausa</span>' : '') + overlay
  updateExample(root, elapsed)
  pointAtKeys(root.querySelector<HTMLElement>('.example-stage')!, elapsed, paused)
}
