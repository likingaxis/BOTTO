import * as T from 'three'
import { label } from './caption.js'
import { shop } from './shop.js'
import type { Snapshot, TvScene } from '../../shared/contracts.js'
import type { PriceBoardView } from './public.js'

type TV = Extract<Snapshot, { role: 'tv' }>
const ease = (x: number) => {
  const a = T.MathUtils.clamp(x, 0, 1)
  return a * a * (3 - 2 * a)
}

export function createPriceScene(canvas: HTMLCanvasElement): TvScene & { deactivate(): void } {
  const params = new URLSearchParams(location.search)
  const side = params.get('dev') === '1' && params.get('angle') === 'side'
  let gl: T.WebGLRenderer | undefined, set: ReturnType<typeof shop> | undefined
  const camera = new T.PerspectiveCamera((2 * Math.atan(3.4 / 10.5) * 180) / Math.PI, 16 / 9, 0.15, 60)
  const frame = canvas.closest<HTMLElement>('.tv-frame')!
  let view: TV | null = null,
    key = '',
    url = '',
    tex: T.Texture | undefined
  let change = 0,
    last = '',
    dirty = true,
    active = false,
    disposed = false
  const hide = () => {
    delete frame.dataset.shop
    canvas.style.visibility = 'hidden'
  }
  const lost = () => {
    hide()
    dirty = true
  }
  const refresh = () => {
    dirty = true
  }
  const clear = () => {
    hide()
    if (!active) return
    active = false
    url = ''
    key = ''
    last = ''
    tex?.dispose()
    tex = undefined
    set?.dispose()
    set = undefined
    gl?.renderLists.dispose()
  }
  function load(src: string) {
    url = src
    const model = set!
    tex?.dispose()
    tex = undefined
    model.photo.visible = false
    if (!model.tag.visible) hide()
    new T.TextureLoader().load(
      src,
      (t) => {
        if (disposed || url !== src || model !== set) {
          t.dispose()
          return
        }
        t.colorSpace = T.SRGBColorSpace
        t.anisotropy = 4
        tex = t
        model.fit(t)
        dirty = true
      },
      undefined,
      () => {
        if (url === src) hide()
      },
    )
  }
  return {
    deactivate() {
      clear()
      view = null
    },
    async prepare(signal) {
      if (signal.aborted) return
      hide()
      canvas.addEventListener('webglcontextlost', lost)
      canvas.addEventListener('webglcontextrestored', refresh)
    },
    sync(v) {
      if (v.game !== 'price' || !['intro', 'draw', 'open', 'locked', 'reveal', 'finale'].includes(v.phase)) {
        clear()
        view = null
        return
      }
      if (!gl) {
        gl = new T.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        })
        gl.setPixelRatio(1)
      }
      if (!set) set = shop()
      active = true
      const next = [v.sessionId, v.roundId, v.phase].join('/')
      if (key !== next) {
        key = next
        change = performance.now()
        dirty = true
      }
      if (view?.paused !== v.paused) dirty = true
      view = v
      const b = v.board as unknown as PriceBoardView | null
      if (b?.kind === 'price' && v.phase !== 'draw' && b.assetUrl !== url) {
        set.inscribe(label(b))
        load(b.assetUrl)
      }
    },
    render(_elapsed, _delta) {
      if (!gl || !active || !set || !view || gl.getContext().isContextLost()) return
      const width = canvas.clientWidth
      if (!width) return
      const reduced =
        frame.dataset.motion === 'still' || matchMedia('(prefers-reduced-motion: reduce)').matches
      const max =
        frame.dataset.quality === 'essential' ? 1920 : frame.dataset.quality === 'medium' ? 2560 : 3840
      const w = Math.min(max, Math.round(width * devicePixelRatio))
      const draw = view.phase === 'draw' || view.phase === 'finale'
      const intro = view.phase === 'intro'
      const result = view.phase === 'reveal'
      const dt = reduced || view.paused ? 10 : (performance.now() - change) / 1000
      const fixed = draw ? dt > 1.3 : intro ? dt > 2.32 : result ? dt > 1.04 : true
      const signature = [key, reduced, w, view.paused].join('/')
      if (!dirty && fixed && last === signature) return
      if (!draw && !tex) return
      if (canvas.width !== w) gl.setSize(w, Math.round((w * 9) / 16), false)
      const { stand, hero, body, point, eyes, tag } = set
      const enter = intro ? 1 - ease((dt - 0.24) / 1.52) : draw ? 1 : 0
      const slide = result ? ease(dt / 0.54) : 0
      const hop = result && !reduced ? Math.sin(Math.PI * ease((dt - 0.2) / 0.67)) : 0
      const offer = intro ? Math.sin(Math.PI * ease((dt - 0.88) / 1.38)) : 0
      camera.position.set(
        side ? 6.6 : -3.2 * enter,
        side ? 3.5 : 2.27 + enter * 1.45,
        side ? 9.8 : 10.5 + enter * 2.7,
      )
      camera.lookAt(0, 2.27, 0)
      const display = intro ? ease((dt - 0.31) / 0.62) : draw ? 0 : 1
      set.plate.visible = display > 0.75
      set.plate.scale.y = ease((display - 0.75) * 4)
      set.feet.visible = display > 0.65
      set.bezel.visible = display > 0
      set.bezel.scale.setScalar(Math.max(0.01, display))
      set.bezel.rotation.y = (1 - display) * 1.25
      stand.position.x = -1.38 * slide
      stand.scale.setScalar(1 - 0.147 * slide)
      hero.position.set(-4.39 - 0.62 * slide, 0.031 + hop * 0.18, -0.46 - 0.18 * slide)
      hero.scale.setScalar(1.02 - 0.25 * slide)
      body.rotation.set(-0.06, 0.37 + 0.12 * offer, 0.081 + offer * 0.065 - hop * 0.13)
      point.rotation.set(0, -0.18, 0.34 + 0.43 * offer + 0.58 * hop)
      point.scale.setScalar(0.81)
      // A single blink in the introduction, never a loop during guessing.
      const blink = intro && !reduced ? Math.sin(Math.PI * ease((dt - 1.7) / 0.17)) : 0
      eyes.scale.y = 1 - 0.9 * blink
      eyes.visible = !result
      set.smile.visible = result
      tag.visible = draw || (intro && !reduced && dt < 0.79)
      tag.position.set(
        -1.02 + (draw ? 1.32 * (1 - ease(dt / 0.96)) : 0),
        2.57 + enter * 0.42 + (intro ? ease(dt / 0.79) * 3 : 0),
        4,
      )
      tag.scale.setScalar(draw ? 1.33 : 1.33 * (1 - ease(dt / 0.79)))
      tag.rotation.set(0.08, draw ? 1.08 * (1 - ease(dt / 1.26)) - 0.5 : -0.5 + dt * 4, -0.23)
      gl.render(set.scene, camera)
      canvas.style.visibility = 'visible'
      frame.dataset.shop = side ? 'side' : 'on'
      dirty = false
      last = fixed ? signature : ''
    },
    dispose() {
      disposed = true
      clear()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', refresh)
      gl?.dispose()
      gl = undefined
    },
  }
}
