import { expect, it } from 'vitest'
import { renderGameStage } from '../clients/tv/game-stages.js'

const players = Array.from({length:15}, (_,i) => ({
  playerId: 'p'+i, name: 'Autore'+i, avatarId:'smile',
}))
const gallery = players.map((_,i) => ({photoNumber:i+1, url:'/media/roll/s/'+i}))
function album(winners?:string[]) {
  const reveal = winners && {
    winnerPlayerIds:winners, maxVotes:winners.length ? 1 : 0,
    entries:gallery.map((photo,i) => ({...photo,authorPlayerId:players[i]!.playerId,votes:winners.includes('p'+i) ? 1 : 0})),
  }
  return renderGameStage({
    game:'roll', phase:reveal ? 'reveal':'open', players,
    board:{kind:'roll',stepName:'vote',gallery,prompt:'Una foto',eligibleCount:15,votedCount:0,
      pages:[gallery.slice(0,5),gallery.slice(5,10),gallery.slice(10)], reveal},
  } as unknown as Parameters<typeof renderGameStage>[0])
}

it('keeps names off all three ballot pages', () => {
  const {stageHtml} = album()
  expect(stageHtml.match(/class="album-page"/g)).toHaveLength(3)
  expect(stageHtml).not.toContain('Autore')
  expect(stageHtml).not.toContain('figcaption')
})
it('credits every author with no false winner on an empty ballot', () => {
  const {stageHtml,promptText} = album([])
  expect(stageHtml.match(/<figcaption>/g)).toHaveLength(15)
  expect(stageHtml).not.toContain('prized')
  expect(promptText).toContain('Nessun voto')
})
it('honours all server winners even on different pages', () => {
  const {stageHtml,promptText} = album(['p1','p12'])
  expect(stageHtml.match(/class="print prized"/g)).toHaveLength(2)
  expect(promptText).toContain('Pari merito')
})
