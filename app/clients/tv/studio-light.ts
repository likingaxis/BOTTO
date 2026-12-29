import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * Generates a high-contrast Nintendo-style toy-studio PMREM environment:
 * darker studio backdrop walls paired with crisp bright softbox strips
 * so clearcoat enamel, CRT glass, and chrome show rich glossy specular bands
 * without ever blowing out warm amber or pastel surfaces.
 */
export function studioLight(renderer: T.WebGLRenderer) {
  const studio = new RoomEnvironment()
  const extras: Array<{ geo: T.BufferGeometry; mat: T.Material }> = []

  // Deepen RoomEnvironment ambient shell slightly so bright softbox strips pop with real contrast
  studio.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial) {
      obj.material.color.multiplyScalar(0.55)
    }
  })

  const addPanel = (
    color: [number, number, number],
    size: [number, number],
    pos: [number, number, number],
    lookAt: [number, number, number],
  ) => {
    const geo = new T.PlaneGeometry(size[0], size[1])
    const mat = new T.MeshBasicMaterial({
      color: new T.Color(color[0], color[1], color[2]),
      side: T.DoubleSide,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(pos[0], pos[1], pos[2])
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2])
    studio.add(mesh)
    extras.push({ geo, mat })
  }

  // Sharp overhead diagonal studio softbox strip (creates signature curved toy glint)
  addPanel([2.1, 2.08, 2.02], [9.5, 2.2], [-2.2, 9.4, 3.8], [0, 0, 0])
  // Warm golden-cream key card upper-left
  addPanel([1.75, 1.5, 1.1], [4.2, 6.2], [-9.2, 5.4, 6.2], [0, 1.5, 0])
  // Crisp narrow specular ribbon front-upper-right
  addPanel([1.85, 2.05, 2.25], [6.5, 1.15], [3.0, 6.8, 8.2], [0, 1.8, 0])
  // Cool Wii sky-aqua side rim strip
  addPanel([0.85, 1.65, 2.05], [4.2, 6.8], [9.4, 3.8, 3.2], [0, 1.5, 0])
  // Soft cool-neutral bounce floor (keeps underside clean without washing out color)
  addPanel([0.75, 0.84, 0.94], [16, 16], [0, -6.0, 0], [0, 0, 0])

  const pmrem = new T.PMREMGenerator(renderer)
  try {
    return pmrem.fromScene(studio, 0.01)
  } finally {
    for (const item of extras) {
      item.geo.dispose()
      item.mat.dispose()
    }
    studio.dispose()
    pmrem.dispose()
  }
}
