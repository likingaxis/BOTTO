import type { Snapshot, TvScene } from '../../shared/contracts.js'

type TvSnapshot = Extract<Snapshot, { role: 'tv' }>

export type TvSceneFactory = (canvas: HTMLCanvasElement) => TvScene

/**
 * Gestore unico del canvas TV e del ciclo di vita TvScene.
 * - Un solo canvas, un solo ciclo requestAnimationFrame.
 * - Se TvScene è assente o solleva un errore (es. perdita WebGL), il client resta
 *   pienamente giocabile in modalità fallback HTML/CSS.
 */
export class TvSceneHost {
  private readonly canvas: HTMLCanvasElement
  private activeScene: (TvScene & {deactivate?():void}) | null = null
  private abortController: AbortController | null = null
  private rafId: number | null = null
  private startTime = 0
  private lastFrameTime = 0
  private lastSnapshot: TvSnapshot | null = null
  private enabled = true
  private fallbackReason: string | null = null

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
  }

  get isFallback(): boolean {
    return !this.enabled || this.activeScene === null || this.fallbackReason !== null
  }

  get statusText(): string {
    if (!this.enabled) return 'Scena disattivata (fallback UI attivo)'
    if (this.fallbackReason) return `Fallback UI (${this.fallbackReason})`
    if (!this.activeScene) return 'Nessuna scena montata (fallback UI attivo)'
    return 'TvScene attiva'
  }

  async mount(scene: TvScene | null): Promise<void> {
    this.unmount()
    this.fallbackReason = null

    if (!scene || !this.enabled) {
      this.canvas.style.display = 'none'
      return
    }

    const controller = new AbortController()
    this.abortController = controller

    try {
      await scene.prepare(controller.signal)
      if (controller.signal.aborted) {
        scene.dispose()
        return
      }
      this.activeScene = scene
      this.canvas.style.display = 'block'
      if (this.lastSnapshot) {
        this.activeScene.sync(this.lastSnapshot)
      }
      this.startLoop()
    } catch (error) {
      this.fallbackReason = error instanceof Error ? error.message : 'errore preparazione scena'
      this.canvas.style.display = 'none'
      try {
        scene.dispose()
      } catch {
        // Ignora errori in cleanup
      }
    }
  }

  sync(view: TvSnapshot | null): void {
    this.lastSnapshot = view
    if (!this.activeScene || !this.enabled) return
    if (!view) {
      this.activeScene.deactivate?.()
      this.canvas.style.display = 'none'
      return
    }
    this.canvas.style.display = 'block'
    try {
      this.activeScene.sync(view)
    } catch (error) {
      this.fallbackReason = error instanceof Error ? error.message : 'errore sync scena'
      this.unmount()
    }
  }

  setEnabled(enabled: boolean, sceneFactory?: TvSceneFactory): void {
    this.enabled = enabled
    if (!enabled) {
      this.unmount()
      this.canvas.style.display = 'none'
    } else if (sceneFactory) {
      void this.mount(sceneFactory(this.canvas))
    }
  }

  private startLoop(): void {
    this.stopLoop()
    this.startTime = performance.now()
    this.lastFrameTime = this.startTime

    const step = (now: number) => {
      if (!this.activeScene || !this.enabled) return
      if (!this.lastSnapshot) {
        this.rafId = requestAnimationFrame(step)
        return
      }
      const elapsedMs = now - this.startTime
      const deltaMs = now - this.lastFrameTime
      this.lastFrameTime = now
      try {
        this.activeScene.render(elapsedMs, deltaMs)
      } catch (error) {
        this.fallbackReason = error instanceof Error ? error.message : 'errore render scena'
        this.unmount()
        return
      }
      this.rafId = requestAnimationFrame(step)
    }

    this.rafId = requestAnimationFrame(step)
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }

  unmount(): void {
    this.stopLoop()
    if (this.abortController) {
      this.abortController.abort()
      this.abortController = null
    }
    if (this.activeScene) {
      try {
        this.activeScene.dispose()
      } catch {
        // Ignora errori in dispose
      }
      this.activeScene = null
    }
  }
}


