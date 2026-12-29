import { io, type Socket } from 'socket.io-client'

export function createClientSocket(): Socket {
  return io(window.location.origin, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 500,
    reconnectionDelayMax: 3000,
  })
}

export class ServerClockSync {
  private offsetMs = 0

  update(serverNowMs: number): void {
    this.offsetMs = serverNowMs - Date.now()
  }

  now(): number {
    return Date.now() + this.offsetMs
  }

  remainingSeconds(closesAtMs: number | null, paused: boolean, remainingMs: number | null): number | null {
    if (paused) {
      return remainingMs !== null ? Math.ceil(remainingMs / 1000) : null
    }
    if (closesAtMs === null) {
      return remainingMs !== null ? Math.ceil(remainingMs / 1000) : null
    }
    const diff = Math.max(0, closesAtMs - this.now())
    return Math.ceil(diff / 1000)
  }
}

export function makeCommandId(prefix = 'cmd'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
