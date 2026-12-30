import { expect, it } from 'vitest'
import { renderGameStage } from '../clients/tv/game-stages.js'
import { HUES_GRID_SRGB } from '../games/hues/public.js'

const players = ['Ada','Eli','Ugo'].map((name,i)=>({name,playerId:String(i),avatarId:'smile'}))
function stage(board:Record<string,unknown>,phase='reveal') {
  return renderGameStage({game:board.kind,phase,players,board} as unknown as Parameters<typeof renderGameStage>[0])
}
function ballot(diffs:number[]) {
  const estimates=diffs.map((diffPercent,i)=>({playerId:String(i),diffPercent,percent:50+diffPercent}))
  return stage({kind:'takes',statement:'Prova',reveal:{validVotes:6,yesCount:3,noCount:3,exactYesPercent:50,estimates}}).stageHtml
}
it('selects by absolute error and credits both sides of a tie',()=>{
  const html=ballot([-35,-5,5])
  expect(html).not.toContain('Ada')
  expect(html).toContain('Eli')
  expect(html).toContain('Ugo')
  expect(ballot([-40,0,15])).toContain('Stima 50%')
})
it('keeps voters off the screen and suppresses cancelled results',()=>{
  const board={kind:'takes',statement:'Prova',stepName:'vote'}
  for(const html of [stage(board,'open').stageHtml,stage({...board,reveal:{cancelledInsufficientVotes:true}}).stageHtml]){
    expect(html).not.toMatch(/Ada|Eli|Ugo|thermometer|best-forecast/)
  }
})
it('keeps word groups anonymous during corrections',()=>{
  const html=stage({kind:'herd',variant:'gemello',promptText:'Cibo',lockedGroups:[{label:'Olive',count:2}]},'locked').stageHtml
  expect(html).toContain('Olive')
  expect(html).not.toMatch(/Ada|Eli|Ugo|avatar-photo|avatar-badge/)
})
it('only marks the secret cell after a valid clue and clusters coincident guesses',()=>{
  const board={kind:'hues',clueGiverId:'0',swatches:HUES_GRID_SRGB}
  const reveal={targetRow:0,targetCol:0,targetCoord:'A1',targetSwatch:'#ffb3c1',guesses:players.slice(1).map(p=>({...p,row:0,col:0,distance:0}))}
  expect(stage(board,'open').stageHtml).not.toContain('bullseye')
  expect(stage({...board,reveal:{...reveal,cancelledNoClue:true}}).stageHtml).not.toContain('bullseye')
  const html=stage({...board,reveal}).stageHtml
  expect(html.match(/bullseye/g)).toHaveLength(1)
  expect(html).toContain('<b>+1</b>')
})
