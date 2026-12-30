import { studioLight } from './studio-light.js'
import * as T from 'three'
import { computeCupsPosesAtElapsed, type CupsBoardView } from '../../games/cups/public.js'

// Units match the arena's CSS width. Keep one context and draw only when the pose changes.
function createTable() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  const canvas = renderer.domElement
  canvas.className = 'cups-gl'
  canvas.setAttribute('aria-hidden', 'true')
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-38.25, 38.25, 26, 0, 0.1, 120)
  camera.position.z = 60
  const cup = new T.Group()
  scene.environment = studioLight(renderer).texture
  const red = new T.MeshPhysicalMaterial({
    color: 0xd90c26,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    reflectivity: 1,
    envMapIntensity: 1.25,
  })
  const ivory = new T.MeshPhysicalMaterial({
    color: 0xfffcf6,
    roughness: 0.15,
    metalness: 0.02,
    clearcoat: 0.9,
    clearcoatRoughness: 0.05,
    envMapIntensity: 0.95,
  })
  const ruby = new T.MeshPhysicalMaterial({
    color: 0xb60d24,
    roughness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.0,
  })
  const shell = new T.Mesh(new T.CylinderGeometry(3, 4.27, 9, 64), red)
  cup.add(shell)
  function ring(radius: number, y: number, tube: number, material: T.Material) {
    const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 12, 64), material)
    mesh.rotation.x = Math.PI / 2
    mesh.position.y = y
    cup.add(mesh)
  }
  ring(4.29, -4.47, 0.31, ivory)
  ring(2.98, 4.47, 0.15, ivory)
  ring(2.42, 4.51, 0.1, ruby)
  for (const y of [-3.6, -3.15, -2.7, 2.7, 3.15]) ring(3.63 - y * 0.141, y, 0.075, red)
  const stripe = new T.Mesh(new T.CylinderGeometry(3.56, 3.8, 1.65, 64, 1, true), ivory)
  cup.add(stripe)
  const key = new T.DirectionalLight(0xfff3e5, 2.4)
  key.position.set(-5, 7, 5)
  const rim = new T.DirectionalLight(0xbdeaff, 2.4)
  rim.position.set(6, 4, -3)
  scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xaaaaff, 1.6))
  const actors: T.Group[] = []
  const sample = cup.clone()
  scene.add(sample)
  renderer.compile(scene, camera)
  renderer.render(scene, camera)
  scene.remove(sample)
  let previousWidth = 0
  canvas.addEventListener('webglcontextlost', () => canvas.parentElement?.classList.remove('models'))
  return (
    arena: HTMLElement,
    board: CupsBoardView,
    poses: ReturnType<typeof computeCupsPosesAtElapsed>,
    lift: boolean,
  ) => {
    if (renderer.getContext().isContextLost()) { arena.classList.remove('models'); return }
    if (canvas.parentElement !== arena) {
      const w = Math.min(2600, Math.max(900, Math.round(arena.clientWidth * devicePixelRatio)))
      if (previousWidth !== w) {
        renderer.setSize(w, Math.round((w * 26) / 76.5), false)
        previousWidth = w
      }
      arena.append(canvas)
    }
    while (actors.length < board.cupCount) {
      const m = cup.clone()
      actors.push(m)
      scene.add(m)
    }
    actors.forEach((m) => (m.visible = false))
    for (const p of poses) {
      const m = actors[p.cupId]!
      m.visible = true
      const front = p.arcY
      m.position.set(
        76.5 * ((p.slotX + 0.5) / board.cupCount - 0.5),
        lift ? 17.95 : 11.7 - 5.1 * front,
        front * 6,
      )
      m.rotation.set(0.26, 0, front * 0.07)
      m.scale.setScalar(1 + front * 0.09)
    }
    renderer.render(scene, camera)
    arena.classList.add('models')
  }
}
let table: ReturnType<typeof createTable> | null = null
let failed = false
// Compile materials during the instructions, before any prizes are timed.
export function warmCups() {
  if (failed || table) return
  try {
    table = createTable()
  } catch {
    failed = true
  }
}
export function paintCups(...args: Parameters<ReturnType<typeof createTable>>) {
  if (failed) return
  try {
    table ??= createTable()
    table(...args)
  } catch {
    failed = true
    args[0].classList.remove('models')
  }
}
