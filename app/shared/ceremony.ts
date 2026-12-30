import type { AwardItem } from './contracts.js'

export function tableTime(players:number) {
  return players <= 6 ? 8000 : players <= 10 ? 8500 : 10500
}

// Keep the saved recap in its original order. Only the live ceremony builds to the title.
export function programme(items:AwardItem[]) {
  const queue=items.filter(a=>a.id!=='award.winner')
  const ordered:AwardItem[]=[]
  while(queue.length) {
    const previous=ordered.at(-1)?.playerIds ?? []
    const different=queue.findIndex(a=>a.playerIds.every(id=>!previous.includes(id)))
    ordered.push(...queue.splice(Math.max(0,different),1))
  }
  ordered.push(...items.filter(a=>a.id==='award.winner'))
  const durations=ordered.map(a=>a.id==='award.winner' ? (a.playerIds.length>1 ? 5600 : 4650) :
    a.playerIds.length>3 || a.subtitle.length>52 ? 4300 : a.playerIds.length>1 ? 3700 : 3250)
  return {awards:ordered,durations,total:durations.reduce((sum,d)=>sum+d,0)}
}

export function awardScene(durations:number[],left:number) {
  let after=0
  for(let i=durations.length-1;i>=0;i--){
    after+=durations[i]!
    if(left<=after)return i
  }
  return 0
}
