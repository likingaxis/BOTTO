import { GAME_ICONS, GAME_TUTORIAL_SLOTS, LESSON_NAMES, type LessonId } from './copy.js'

const paths: Record<string, string> = {
  audio: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  screen: 'M3 4h18v13H3z M8 21h8M12 17v4',
  party: 'M2 22l5-14 9 9z M12 9q4-3 2-7 M15 12q4-4 7-2 M19 4l1-1 M21 16l1 1 M6 3l1 1',
  network: 'M2 8q10-9 20 0 M5 12q7-6 14 0 M8 16q4-3 8 0 M12 19v1',
  settings:
    'M4 6h6m4 0h6M4 12h1m4 0h11M4 18h10m4 0h2 M14 6a2 2 0 1 1-4 0a2 2 0 1 1 4 0M9 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0M18 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  help: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17v.2',
  phone: 'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M11 18h2',
  back: 'M21 12H4m7-7-7 7 7 7',
}
export function symbol(key: string) {
  return `<svg class="deck-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
}
export function head(title: string, detail = '') {
  return `<header class="deck-head"><span class="deck-brand">BOTTO!</span><h1>${title}</h1><span class="deck-detail">${detail}</span></header>`
}
export function example() {
  return `<div class="take-example" aria-label="Esempio. Sei sì su dieci voti equivalgono al sessanta per cento.">
    <strong>Esempio</strong><div><div class="votes" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i>${i < 6 ? 'Sì' : 'No'}</i>`).join('')}</div>
    <div class="track"><i></i></div></div><b>6 su 10 = 60%</b></div>`
}
const examples:Partial<Record<LessonId,string[]>>={
higher:['Primo · 30','Secondo · 42','▲ Più alto'],
hues:['Indizio · Limone','Tocca il giallo'],
herd:['Gemello','Pizza + Pizza','Coppia!'],
cups:['Segui la coppa','Aspetta lo stop','Tocca il bicchiere'],
song:['Scrivi il titolo','Puoi cantare','Gli altri votano'],
}
export function lessonBody(id: LessonId, recall: boolean) {
  const lesson = GAME_TUTORIAL_SLOTS[id]
  const icon = GAME_ICONS[id]
  return `<div class="lesson-body">
    ${icon ? `<img alt="" src="${icon}">` : ''}
    <article>${recall ? `<h2>${lesson.recall}</h2>` : `<h2>${lesson.headline}</h2>${lesson.steps.map((step) => `<p>${step}</p>`).join('')}`}</article></div>
    ${recall?'':id==='takes'?example():examples[id]?`<div class="demo-strip"><small>${id==='song'||id==='cups'?'In breve':'Esempio'}</small>${examples[id]!.map((step,i)=>`<span style="--n:${i}">${step}</span>`).join('')}</div>`:''}`
}
export function guide(id: LessonId) {
  return `${head('Come si gioca?', 'Regole')}
  <div class="guide-page"><nav>${(Object.keys(GAME_TUTORIAL_SLOTS) as LessonId[])
    .map(
      (k) =>
        `<button data-action="lesson" data-id="${k}" aria-pressed="${id === k}">${LESSON_NAMES[k]}</button>`,
    )
    .join('')}</nav>
  <div class="guide-sheet"><strong>${LESSON_NAMES[id]}</strong>${lessonBody(id, false)}</div></div>
  <footer class="dock"><button class="btn" data-action="back-home">${symbol('back')} Indietro</button><span>Entra con il QR della sala e rispondi dal telefono.</span></footer>`
}
