import type { Snapshot } from '../../shared/contracts.js'
type Player = Extract<Snapshot, { role: 'player' }>

// Clock, peer replies, points and pairing updates have independent UI paths.
export function sameInteraction(a: Player, b: Player) {
  return (
    ['open', 'lobby'].includes(a.phase) &&
    a.phase === b.phase &&
    a.sessionId === b.sessionId &&
    a.playerId === b.playerId &&
    a.playerName === b.playerName &&
    a.avatarId === b.avatarId &&
    a.game === b.game &&
    a.roundId === b.roundId &&
    a.stepId === b.stepId &&
    a.paused === b.paused &&
    a.spectator === b.spectator &&
    a.answered === b.answered &&
    JSON.stringify(a.prompt) === JSON.stringify(b.prompt)
  )
}
