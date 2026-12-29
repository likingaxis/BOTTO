import type { HuesQuestionPrivate } from './server.js'

export function loadHuesRounds(count = 15): HuesQuestionPrivate[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `hues-r-${i + 1}`,
    roundIndex: i,
    fixedTargetRow: null,
    fixedTargetCol: null,
    fixedClueGiverIndex: null,
  }))
}
