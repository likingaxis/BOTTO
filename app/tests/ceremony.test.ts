import { expect, it } from 'vitest'
import { tableTime, programme, awardScene } from '../shared/ceremony.js'
import type { AwardItem } from '../shared/contracts.js'

const item=(id:string,...playerIds:string[]):AwardItem=>({id,title:'Titolo',subtitle:'Una prova',playerIds})

it('keeps the original recap but closes the show with all champions',()=>{
  const list=[item('award.winner','1','2','3','4'), item('award.flash','2'),item('award.sniper','2'),item('award.surge','5')]
  const show=programme(list)
  expect(show.awards.map(a=>a.id)).toEqual(['award.flash','award.surge','award.sniper','award.winner'])
  expect(show.awards.at(-1)?.playerIds).toHaveLength(4)
  expect(list[0]!.id).toBe('award.winner')
  expect(show.durations.at(-1)).toBe(5600)
})
it('uses remaining server time at every boundary and holds the last card',()=>{
  const durations=[3250,4300,4650]
  expect(awardScene(durations,12200)).toBe(0)
  expect(awardScene(durations,8951)).toBe(0)
  expect(awardScene(durations,8950)).toBe(1)
  expect(awardScene(durations,4650)).toBe(2)
  expect(awardScene(durations,-120)).toBe(2)
})
it('gives two columns more reading time',()=>{
  expect([2,6,9,15].map(tableTime)).toEqual([8000,8000,8500,10500])
})
