// TV-specific renderer derived from games/price/scene.ts. Keep the shared shop geometry.
import { studioLight } from './studio-light.js'
import * as T from 'three'
import { label } from '../../games/price/caption.js'
import { shop } from '../../games/price/shop.js'
import type { Snapshot, TvScene } from '../../shared/contracts.js'
import type { PriceBoardView } from '../../games/price/public.js'

type TV = Extract<Snapshot, { role: 'tv' }>
const ease = (x: number) => {
  const a = T.MathUtils.clamp(x, 0, 1)
  return a * a * (3 - 2 * a)
}

function upgradeShopMaterials(
  set: ReturnType<typeof shop>,
  envMap: T.Texture,
): T.Material[] {
  const created: T.Material[] = []
  const track = <M extends T.Material>(m: M): M => {
    created.push(m)
    return m
  }

  // Hero yellow € price tag materials (rich glossy mango-amber enamel + mirror chrome + pearl €)
  const tagEnamel = track(
    new T.MeshPhysicalMaterial({
      color: 0xf48200,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      reflectivity: 1,
      envMap,
      envMapIntensity: 1.08,
    }),
  )
  const tagChrome = track(
    new T.MeshStandardMaterial({
      color: 0xd8eaf7,
      metalness: 0.95,
      roughness: 0.07,
      envMap,
      envMapIntensity: 1.65,
    }),
  )
  const tagPearl = track(
    new T.MeshPhysicalMaterial({
      color: 0xfffefa,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.045,
      envMap,
      envMapIntensity: 0.9,
    }),
  )

  for (const piece of set.tag.children) {
    if (piece instanceof T.Mesh) {
      if (piece.geometry instanceof T.ExtrudeGeometry) piece.material = tagEnamel
      else if (piece.geometry instanceof T.TorusGeometry) piece.material = tagChrome
      else piece.material = tagPearl
    }
  }

  // Shared Wii glossy finishes for foreground protagonists (TV mascot + display stand)
  const wiiAqua = track(
    new T.MeshPhysicalMaterial({
      color: 0x00b4cc,
      roughness: 0.16,
      metalness: 0.03,
      clearcoat: 1,
      clearcoatRoughness: 0.045,
      envMap,
      envMapIntensity: 1.05,
    }),
  )
  const wiiTeal = track(
    new T.MeshPhysicalMaterial({
      color: 0x006e8c,
      roughness: 0.19,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.06,
      envMap,
      envMapIntensity: 0.95,
    }),
  )
  const crtGlass = track(
    new T.MeshPhysicalMaterial({
      color: 0x081830,
      roughness: 0.05,
      metalness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      reflectivity: 1,
      envMap,
      envMapIntensity: 1.45,
      fog: false,
    }),
  )
  const wiiPearl = track(
    new T.MeshPhysicalMaterial({
      color: 0xfaf7f0,
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      envMap,
      envMapIntensity: 0.85,
    }),
  )
  const wiiNavy = track(
    new T.MeshPhysicalMaterial({
      color: 0x153159,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.78,
      clearcoatRoughness: 0.08,
      envMap,
      envMapIntensity: 0.88,
    }),
  )
  const chrome = track(
    new T.MeshStandardMaterial({
      color: 0xbcd0df,
      metalness: 0.88,
      roughness: 0.12,
      envMap,
      envMapIntensity: 1.42,
    }),
  )
  const brushedAluminum = track(
    new T.MeshStandardMaterial({
      color: 0xa6bccb,
      metalness: 0.62,
      roughness: 0.24,
      envMap,
      envMapIntensity: 1.05,
    }),
  )

  const byHex = new Map<number, T.Material>([
    [0x00c8db, wiiAqua],
    [0x007897, wiiTeal],
    [0x086180, wiiTeal],
    [0x0084af, wiiTeal],
    [0x06455b, wiiTeal],
    [0x051126, crtGlass],
    [0xfffcf6, wiiPearl],
    [0x153055, wiiNavy],
    [0x849da9, chrome],
    [0x98acb9, brushedAluminum],
  ])

  for (const root of [set.hero, set.stand]) {
    root.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      if (!(obj.material instanceof T.MeshPhongMaterial)) return
      if (obj.material.transparent) return
      const replacement = byHex.get(obj.material.color.getHex())
      if (replacement) obj.material = replacement
    })
  }

  // Subtle studio glint & aqua rim lights to animate clearcoat bevels without washing out amber/white
  const glint = new T.DirectionalLight(0xfffaf0, 0.36)
  glint.position.set(-4.2, 6.8, 7.2)
  const aquaRim = new T.DirectionalLight(0x88eeff, 0.38)
  aquaRim.position.set(5.8, 4.2, 3.4)
  set.scene.add(glint, aquaRim)

  return created
}

export function createPriceScene(canvas: HTMLCanvasElement): TvScene & { deactivate(): void } {
  const params = new URLSearchParams(location.search)
  const side = params.get('dev') === '1' && params.get('angle') === 'side'
  let reflection: ReturnType<typeof studioLight> | undefined
  let gl: T.WebGLRenderer | undefined, set: ReturnType<typeof shop> | undefined
  let extraMaterials: T.Material[] = []
  const camera = new T.PerspectiveCamera((2 * Math.atan(3.4 / 10.5) * 180) / Math.PI, 16 / 9, 0.15, 60)
  const frame = canvas.closest<HTMLElement>('.tv-frame')!
  let view: TV | null = null,
    key = '',
    url = '',
    captionText = '',
    tex: T.Texture | undefined
  let change = 0,
    last = '',
    dirty = true,
    active = false,
    disposed = false

  // Ensure the 3D enamel plaque re-inscribes once Fredoka finishes loading
  if (typeof document !== 'undefined' && document.fonts) {
    void document.fonts.load('600 128px Fredoka').then(() => {
      if (!disposed && set && captionText) {
        set.inscribe(captionText)
        dirty = true
      }
    })
  }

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
    captionText = ''
    key = ''
    last = ''
    tex?.dispose()
    tex = undefined
    set?.dispose()
    set = undefined
    for (const m of extraMaterials) m.dispose()
    extraMaterials = []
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
      if (!set) {
        set = shop()
        reflection ??= studioLight(gl)
        extraMaterials = upgradeShopMaterials(set, reflection.texture)
      }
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
        captionText = label(b)
        set.inscribe(captionText)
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
      const liveDraw = draw && !reduced && !view.paused
      const fixed = liveDraw ? false : draw ? dt > 1.3 : intro ? dt > 2.32 : result ? dt > 1.04 : true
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
      // In front view the live photo and its caption share one accessible card.
      const showFrame = side || intro
      set.plate.visible = showFrame && display > 0.75
      set.plate.scale.y = ease((display - 0.75) * 4)
      set.feet.visible = showFrame && display > 0.65
      set.bezel.visible = showFrame && display > 0
      set.bezel.scale.setScalar(Math.max(0.01, display))
      set.bezel.rotation.y = (1 - display) * 1.25
      stand.position.x = -1.38 * slide
      stand.scale.setScalar(1 - 0.147 * slide)
      const drawBob = liveDraw ? Math.sin(dt * 2.5) * 0.11 : 0
      const drawTurn = liveDraw ? Math.sin(dt * 1.65) * 0.22 : 0
      const drawWave = liveDraw ? Math.sin(dt * 4.8) * 0.14 : 0
      const drawBounce = liveDraw ? Math.abs(Math.sin(dt * 2.5)) * 0.055 : 0
      hero.position.set(-4.39 - 0.62 * slide, 0.031 + hop * 0.18 + drawBounce, -0.46 - 0.18 * slide)
      hero.scale.setScalar(1.02 - 0.25 * slide)
      body.rotation.set(-0.06, 0.37 + 0.12 * offer + drawTurn * 0.2, 0.081 + offer * 0.065 - hop * 0.13)
      point.rotation.set(0, -0.18, 0.34 + 0.43 * offer + 0.58 * hop + drawWave)
      point.scale.setScalar(0.81)
      // A single blink in the introduction, never a loop during guessing.
      const blink = intro && !reduced ? Math.sin(Math.PI * ease((dt - 1.7) / 0.17)) : 0
      eyes.scale.y = 1 - 0.9 * blink
      eyes.visible = !result
      set.smile.visible = result
      tag.visible = draw || (intro && !reduced && dt < 0.79)
      tag.position.set(
        -1.02 + (draw ? 1.32 * (1 - ease(dt / 0.96)) : 0),
        2.57 + enter * 0.42 + drawBob + (intro ? ease(dt / 0.79) * 3 : 0),
        4,
      )
      tag.scale.setScalar(draw ? 1.33 : 1.33 * (1 - ease(dt / 0.79)))
      tag.rotation.set(
        0.08 + drawBob * 0.22,
        draw ? 1.08 * (1 - ease(dt / 1.26)) - 0.5 + drawTurn : -0.5 + dt * 4,
        -0.23 + drawTurn * 0.12,
      )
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
      reflection?.dispose()
      gl?.dispose()
      gl = undefined
    },
  }
}
