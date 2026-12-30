import { expect, it } from 'vitest'
import { renderGameStage } from '../clients/tv/game-stages.js'

const players = ['Ada','Eli'].map((name,i)=>({name,playerId:String(i),avatarId:'smile'}))
function stage(board:Record<string,unknown>,phase='open') {
  return renderGameStage({game:board.kind,phase,players,board} as unknown as Parameters<typeof renderGameStage>[0])
}

it('groups identical estimates without revealing the year or names at lock',()=>{
  const html=stage({kind:'year',category:'Spazio',event:'Luna',previewYears:[1967,1967,1971]},'locked').stageHtml
  expect(html).toContain('×2')
  expect(html).not.toMatch(/1969|Ada|Eli/)
})

it('credits both sides of the target at equal distance',()=>{
  const entries=[1967,1971].map((estimatedYear,i)=>({playerId:String(i),estimatedYear,absDiffYears:2}))
  const result=stage({kind:'year',category:'Spazio',event:'Luna',reveal:{targetYear:1969,closestPlayerIds:['0','1'],entries}},'reveal')
  expect(result.promptText).toContain('2 anni')
  expect(result.stageHtml).toMatch(/1967.*Ada.*1969.*1971.*Eli/s)
})

it('uses the configured clue percentage and waits for reveal to print the date',()=>{
  const board={kind:'age',assetUrl:'/photo',stepName:'first',clueLimit:65,lockedPlayerIds:[]}
  expect(stage(board).stageHtml).toContain('65%')
  expect(stage(board).stageHtml).not.toContain('Scatto del')
  const reveal={photoDate:'2020-03-12',ageAtPhoto:35,personName:'Ada',targetBandLabel:'35–39',entries:[]}
  expect(stage({...board,reveal},'reveal').stageHtml).toContain('12/03/2020')
})

it('keeps two later frames covered and the title private',()=>{
  const html=stage({kind:'frames',frameIndex:1,visibleAssetUrls:['/one']}).stageHtml
  expect(html.match(/<b>\?<\/b>/g)).toHaveLength(2)
  expect(html).toContain('src="/one"')
})

it('puts the first correct singer on the record before the vote',()=>{
  const result=stage({kind:'song',stepName:'invite',winnerId:'0'})
  expect(result.stageHtml).toContain('Ada')
  expect(result.promptText).toContain('100%')
})
