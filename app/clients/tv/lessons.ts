import { HUES_COL_LABELS, HUES_GRID_SRGB, HUES_ROW_LABELS } from '../../games/hues/public.js'
import { GAME_ICONS, GAME_TUTORIAL_SLOTS, LESSON_NAMES, type LessonId } from './copy.js'
import { GLOVE_SVG } from './lesson.js'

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

const CUP_TROPHY_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true" class="tuto-trophy-svg"><path d="M12 8h24v11c0 8-5 13-12 13s-12-5-12-13V8Z" fill="#ffd233" stroke="#9e5a00" stroke-width="3" stroke-linejoin="round"/><path d="M12 12H6c0 7 3 10 7 10M36 12h6c0 7-3 10-7 10" fill="none" stroke="#f3a417" stroke-width="3" stroke-linecap="round"/><path d="M20 32h8v6h-8zM15 38h18v4H15z" fill="#e68f0c" stroke="#9e5a00" stroke-width="2.5" stroke-linejoin="round"/></svg>`

const PARTY_CUP_SMALL_SVG = `<svg viewBox="0 0 110 120" aria-hidden="true" class="tuto-cup-svg"><defs><linearGradient id="tuto-cup-g" x1="0" y1="0" x2="1" y2="0.2"><stop offset="0%" stop-color="#ff7a72"/><stop offset="42%" stop-color="#ee323d"/><stop offset="100%" stop-color="#9e1022"/></linearGradient></defs><path d="M18 104 L28 18 Q55 10 82 18 L92 104 Q55 114 18 104 Z" fill="url(#tuto-cup-g)" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/><ellipse cx="55" cy="18" rx="27" ry="6.5" fill="#ffd9d6" stroke="#ffffff" stroke-width="2.5"/><path d="M27 54 Q55 60 83 54" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="4" stroke-linecap="round"/></svg>`

const VINYL_SVG = `<svg viewBox="0 0 120 120" aria-hidden="true" class="tuto-vinyl-svg"><circle cx="60" cy="60" r="54" fill="#1e2a3a" stroke="#fff" stroke-width="4"/><circle cx="60" cy="60" r="42" fill="none" stroke="#394d66" stroke-width="2"/><circle cx="60" cy="60" r="32" fill="none" stroke="#394d66" stroke-width="2"/><circle cx="60" cy="60" r="19" fill="#ff5fa2" stroke="#fff" stroke-width="3"/><circle cx="60" cy="60" r="5" fill="#1e2a3a"/></svg>`

const LOCK_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" class="tuto-lock-svg"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="#00a675" stroke="#006647" stroke-width="1.8"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#006647" stroke-width="2.2" stroke-linecap="round"/></svg>`

const MIC_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" class="tuto-mic-svg"><rect x="8" y="3" width="8" height="12" rx="4" fill="#fff" stroke="#a31c74" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" fill="none" stroke="#a31c74" stroke-width="2" stroke-linecap="round"/></svg>`

function glove(extraClass = ''): string {
  return `<div class="tuto-glove ${extraClass}" aria-hidden="true">${GLOVE_SVG}</div>`
}

function host(pose: 'point' | 'cheer' | 'idle' = 'point'): string {
  return `<div class="tuto-host pose-${pose}" aria-hidden="true"></div>`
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

function renderPriceGuideDemo(): string {
  const thumb = new URL('../../content/price/media/item-23.jpg', import.meta.url).href
  return `<div class="tuto-stage tuto-price-mini" data-demo="price" aria-label="Esempio. Scrivi 18 euro, conferma la stima e scopri il prezzo 20 euro.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('point')}
    <div class="tuto-board">
      <div class="tuto-price-card">
        <img src="${thumb}" alt="Telefono a forma di hamburger">
        <span>Telefono a hamburger</span>
        <strong>20 €</strong>
      </div>
      <div class="tuto-verdict-pill">Solo 2 € di differenza!</div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen">
        <div class="tuto-ph-title">La tua stima</div>
        <div class="tuto-ph-field">18 €</div>
        <div class="tuto-ph-btn is-primary is-target">Conferma stima</div>
        <div class="tuto-ph-receipt"><b>✓</b>Stima ricevuta!</div>
        ${glove('glove-price-mini')}
      </div>
    </div>
  </div>`
}

function renderHigherDemo(): string {
  return `<div class="tuto-higher" data-demo="higher" aria-label="Esempio. Il primo chiosco vende 30 gelati e il secondo 42.">
    <div class="lesson-cue" role="status"><span>Come si gioca?</span><span>Ora iniziamo il gioco</span><strong>Inizio gioco</strong></div>
    <div class="ice-pair">
      <div><small>Chiosco Sole</small><b>30</b></div>
      <div><small>Chiosco Luna</small><b><span>?</span><em>42</em></b></div>
    </div>
    <aside><b>Chiosco Luna</b><strong>▲ Di più</strong><strong>▼ Di meno</strong>${glove('ice-hand')}</aside>
    <p><span>Il primo chiosco ha venduto 30 gelati.</span><span>E il secondo? Di più o di meno?</span><span>Scegli sul telefono.</span><span>42 gelati! Di più!</span></p>
  </div>`
}

function renderCupsDemo(): string {
  return `<div class="tuto-stage tuto-cups" data-demo="cups" aria-label="Esempio Bicchieri matti. La coppa inizia sotto il bicchiere 1, scambia con il 2 e si sceglie il bicchiere 2.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('point')}
    <div class="tuto-board">
      <div class="tuto-topic">Segui la coppa!</div>
      <div class="tuto-cups-table">
        <div class="tuto-slot slot-1">
          <div class="tuto-cup-actor cup-a">
            ${PARTY_CUP_SMALL_SVG}
            <div class="tuto-prize is-cup">${CUP_TROPHY_SVG}</div>
          </div>
          <span class="tuto-slot-num">1</span>
        </div>
        <div class="tuto-slot slot-2">
          <div class="tuto-cup-actor cup-b">
            ${PARTY_CUP_SMALL_SVG}
            <div class="tuto-prize is-empty">—</div>
          </div>
          <span class="tuto-slot-num">2</span>
        </div>
        <div class="tuto-slot slot-3">
          <div class="tuto-cup-actor cup-c">
            ${PARTY_CUP_SMALL_SVG}
            <div class="tuto-prize is-star">★</div>
          </div>
          <span class="tuto-slot-num">3</span>
        </div>
        <div class="tuto-swap-arrow" aria-hidden="true">1 ⇄ 2</div>
      </div>
      <div class="tuto-verdict-pill cups-verdict">Era sotto il 2!</div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen">
        <div class="tuto-ph-title">Dove è finita?</div>
        <div class="tuto-ph-cups-btns">
          <div class="tuto-ph-btn" aria-label="Bicchiere 1">${PARTY_CUP_SMALL_SVG}1</div>
          <div class="tuto-ph-btn is-primary is-target" aria-label="Bicchiere 2">${PARTY_CUP_SMALL_SVG}2</div>
          <div class="tuto-ph-btn" aria-label="Bicchiere 3">${PARTY_CUP_SMALL_SVG}3</div>
        </div>
        <div class="tuto-ph-receipt"><b>✓</b>Scelta: 2!</div>
        ${glove('glove-cups')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">La coppa è sotto il bicchiere 1.</span>
      <span class="cap-2">Segui lo scambio tra 1 e 2…</span>
      <span class="cap-3">Stop! Tocca Bicchiere 2!</span>
    </div>
  </div>`
}

function renderTakesDemo(): string {
  const dots = Array.from(
    { length: 10 },
    (_, i) => `<i class="${i < 6 ? 'is-yes' : 'is-no'}" style="--di:${i}"></i>`,
  ).join('')
  return `<div class="tuto-stage tuto-takes" data-demo="takes" aria-label="Esempio Hot Take. Passo 1 voto anonimo Sì o No. Passo 2 previsione percentuale. Sei sì su dieci voti equivalgono al sessanta per cento.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('point')}
    <div class="tuto-board">
      <div class="tuto-diner-card">
        <div class="tuto-diner-quote">«Le patatine degli altri sono più buone»</div>
        <div class="tuto-anon-row" aria-hidden="true">${dots}</div>
        <div class="tuto-anon-legend">
          <span class="tuto-anon-hidden">10 voti anonimi · nessun nome</span>
          <span class="tuto-anon-reveal"><b>6 su 10 = 60%</b> Sì</span>
        </div>
      </div>
      <div class="tuto-steps-pills">
        <span class="ts-1">1 · Vota in segreto</span>
        <span class="ts-2">2 · Stima la % di sì</span>
      </div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen takes-screen">
        <div class="tuto-takes-step step-vote">
          <div class="tuto-ph-chip">Passo 1 · Anonimo</div>
          <div class="tuto-ph-title">La tua opinione</div>
          <div class="tuto-ph-row">
            <div class="tuto-ph-btn is-yes">Sì</div>
            <div class="tuto-ph-btn is-no is-target-1">No</div>
          </div>
        </div>
        <div class="tuto-takes-step step-est">
          <div class="tuto-ph-chip is-accent">Passo 2 · Previsione</div>
          <div class="tuto-ph-title">Quanti hanno detto Sì?</div>
          <div class="tuto-ph-percent">60%</div>
          <div class="tuto-ph-slider"><i class="tuto-slider-fill"></i><em class="tuto-slider-knob"></em></div>
          <div class="tuto-ph-btn is-primary is-target-2">Conferma 60%</div>
        </div>
        <div class="tuto-ph-receipt"><b>✓</b>Previsione: 60%</div>
        ${glove('glove-takes')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Passo 1: vota Sì o No in segreto.</span>
      <span class="cap-2">Passo 2: sposta lo slider su 60%.</span>
      <span class="cap-3">6 su 10 = 60%! Conta quanto ti avvicini.</span>
    </div>
  </div>`
}

function renderHerdDemo(): string {
  return `<div class="tuto-stage tuto-herd" data-demo="herd" aria-label="Esempio Mente alveare. In Gregge vince Pizza con 3 risposte. In Gemello vince la coppia Olive con 2. Ghiaccio isolato riceve la Mucca Rosa.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('point')}
    <div class="tuto-board">
      <div class="tuto-topic">Cosa sparisce per primo dal buffet?</div>
      <div class="tuto-rule-switch">
        <span class="rule-gregge">GREGGE · la più comune</span>
        <span class="rule-gemello">GEMELLO · in due!</span>
      </div>
      <div class="tuto-herd-groups">
        <div class="tuto-hg hg-pizza">
          <b>Pizza</b><strong>×3</strong>
          <small>Maggioranza (Gregge)</small>
        </div>
        <div class="tuto-hg hg-olive">
          <b>Olive</b><strong>×2</strong>
          <small>Coppia! (Gemello)</small>
        </div>
        <div class="tuto-hg hg-ice">
          <b>Ghiaccio</b><strong>×1</strong>
          <small class="tuto-pink-badge">Mucca Rosa</small>
        </div>
      </div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen">
        <div class="tuto-ph-title">La tua risposta</div>
        <div class="tuto-ph-field tuto-typing">Olive</div>
        <div class="tuto-ph-btn is-primary is-target">Invia</div>
        <div class="tuto-ph-note">Scrivi senza dirla a voce!</div>
        ${glove('glove-herd')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Scrivi una parola in segreto e premi Invia.</span>
      <span class="cap-2">Gregge: vince il gruppo più grande (Pizza ×3).</span>
      <span class="cap-3">Gemello: punti pieni in due (Olive ×2)!</span>
    </div>
  </div>`
}

function renderHuesDemo(): string {
  const targetRow = 1 // '2'
  const targetCol = 2 // 'C' => C2
  const guessRow = 2 // '3'
  const guessCol = 2 // 'C' => C3
  const targetColor = HUES_GRID_SRGB[targetRow]![targetCol]!
  const cells = HUES_GRID_SRGB.map((row, r) =>
    row
      .map((hex, c) => {
        const isTarget = r === targetRow && c === targetCol
        const isGuess = r === guessRow && c === guessCol
        return `<i style="background:${hex}" class="${isTarget ? 'is-secret' : isGuess ? 'is-pick' : ''}">${isTarget ? '★' : isGuess ? '●' : ''}</i>`
      })
      .join(''),
  ).join('')
  const colHead = HUES_COL_LABELS.map((l) => `<span>${l}</span>`).join('')
  const rowHead = HUES_ROW_LABELS.map((l) => `<span>${l}</span>`).join('')

  return `<div class="tuto-stage tuto-hues" data-demo="hues" aria-label="Esempio Sfumature. Il Suggeritore vede solo C2 e dice Limone, poi conferma Indizio dato. Gli altri toccano C3 sulla griglia 6 per 6.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('point')}
    <div class="tuto-hues-roles">
      <div class="tuto-role-phone role-clue">
        <div class="tuto-role-tag">Suggeritore</div>
        <div class="tuto-screen">
          <div class="tuto-secret-swatch" style="background:${targetColor}"><span>C2</span></div>
          <div class="tuto-speech-bubble">«Limone!»</div>
          <div class="tuto-ph-btn is-primary is-target-clue">Indizio dato!</div>
          <small class="tuto-keep-secret">Non mostrare lo schermo</small>
        </div>
      </div>
      <div class="tuto-role-arrow" aria-hidden="true">→</div>
      <div class="tuto-role-phone role-guess">
        <div class="tuto-role-tag is-guess">Chi indovina</div>
        <div class="tuto-screen">
          <div class="tuto-hue-grid-wrap">
            <div class="tuto-hue-cols"><span></span>${colHead}</div>
            <div class="tuto-hue-body">
              <div class="tuto-hue-rows">${rowHead}</div>
              <div class="tuto-hue-grid">${cells}</div>
            </div>
          </div>
          <div class="tuto-hue-result"><b>C2 ★</b> · Tocchi <strong>C3 = 60%</strong></div>
          ${glove('glove-hues')}
        </div>
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Suggeritore: dai un indizio («Limone!») e conferma.</span>
      <span class="cap-2">Gli altri: toccano la casella più vicina (C3).</span>
      <span class="cap-3">C2 ★ vs C3: distanza 1 = 60% dei punti!</span>
    </div>
  </div>`
}

function renderSongDemo(): string {
  return `<div class="tuto-stage tuto-song" data-demo="song" aria-label="Esempio Indovina la canzone. Ascolta la clip, scrivi il titolo fittizio Il calzino spaziale, scegli se cantare o passare, poi la sala vota.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('cheer')}
    <div class="tuto-board">
      <div class="tuto-vinyl-wrap">
        ${VINYL_SVG}
        <div class="tuto-sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="tuto-song-meta">
        <div class="tuto-topic">Brano dimostrativo (senza audio)</div>
        <strong>«Il calzino spaziale»</strong>
        <div class="tuto-lock-pill">${LOCK_SVG} Punti base sempre al sicuro</div>
      </div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen song-screen">
        <div class="tuto-song-step ss-type">
          <div class="tuto-ph-chip">1 · Ascolta e scrivi</div>
          <div class="tuto-ph-field tuto-typing-song">Il calzino spaziale</div>
          <div class="tuto-ph-btn is-primary is-target-song">Invia</div>
        </div>
        <div class="tuto-song-step ss-sing">
          <div class="tuto-ph-chip is-accent">2 · Se indovini per primo</div>
          <div class="tuto-ph-btn is-sing">${MIC_SVG} Canto!</div>
          <div class="tuto-ph-btn is-pass">${LOCK_SVG} Passo (tengo i punti)</div>
        </div>
        <div class="tuto-song-step ss-vote">
          <div class="tuto-ph-chip">3 · Voto sala</div>
          <div class="tuto-ph-title">Ha cantato bene?</div>
          <div class="tuto-ph-row">
            <span class="tuto-ph-btn is-yes">Sì</span>
            <span class="tuto-ph-btn is-no">No</span>
          </div>
        </div>
        ${glove('glove-song')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">1 · Scrivi il titolo esatto e premi Invia.</span>
      <span class="cap-2">2 · Puoi cantare per il bonus o passare.</span>
      <span class="cap-3">3 · Se canti, vota tutta la sala!</span>
    </div>
  </div>`
}

function renderChestsDemo(): string {
  return `<div class="tuto-stage tuto-chests" data-demo="chests" aria-label="Esempio Le tre casse. La sala consiglia a voce. Solo chi ha le casse sul telefono ne sceglie una.">
    <span class="tuto-badge">INTERMEZZO</span>
    ${host('cheer')}
    <div class="tuto-board">
      <div class="tuto-topic">Consigliate a voce!</div>
      <div class="tuto-chests-row">
        <div class="tuto-chest-item">
          <span class="tuto-advice">«La 1!»</span>
          <img src="/assets/icons/party/chest.webp" alt="">
          <b>1</b>
        </div>
        <div class="tuto-chest-item is-chosen">
          <span class="tuto-advice">«No, la 2!»</span>
          <img src="/assets/icons/party/chest.webp" alt="">
          <b>2</b>
        </div>
        <div class="tuto-chest-item">
          <span class="tuto-advice">«La 3!»</span>
          <img src="/assets/icons/party/chest.webp" alt="">
          <b>3</b>
        </div>
      </div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen">
        <div class="tuto-ph-title">Scegli una cassa</div>
        <div class="tuto-ph-btn">Cassa 1</div>
        <div class="tuto-ph-btn is-primary is-target">Cassa 2</div>
        <div class="tuto-ph-btn">Cassa 3</div>
        ${glove('glove-chests')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Tutti consigliano a voce · Chi ha le casse sul telefono sceglie!</span>
    </div>
  </div>`
}

function renderBandSlotDemo(): string {
  return `<div class="tuto-stage tuto-slot" data-demo="bandSlot" aria-label="Esempio Slot delle bande. Gratta il biglietto o tocca Scopri. Solo chi ha la leva gira i rulli. Due uguali valgono 5 punti a testa, tris vale 10.">
    <span class="tuto-badge">INTERMEZZO</span>
    ${host('cheer')}
    <div class="tuto-board">
      <div class="tuto-topic">Le bande in gara</div>
      <div class="tuto-reels">
        <div class="tuto-reel is-match"><img src="/assets/icons/party/cherry.webp" alt=""></div>
        <div class="tuto-reel"><img src="/assets/icons/party/lemon.webp" alt=""></div>
        <div class="tuto-reel is-match"><img src="/assets/icons/party/cherry.webp" alt=""></div>
      </div>
      <div class="tuto-slot-payouts">
        <span>2 uguali = <b>+5 a testa</b></span>
        <span>Tris = <b>+10 a testa</b></span>
      </div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen">
        <div class="tuto-ph-title">La tua banda</div>
        <div class="tuto-ticket">
          <img src="/assets/icons/party/cherry.webp" alt="">
          <span>Gratta o scopri</span>
        </div>
        <div class="tuto-ph-btn is-primary is-target">Scopri</div>
        <div class="tuto-ph-note">Solo chi ha la leva gira i rulli!</div>
        ${glove('glove-slot')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Gratta o tocca Scopri · Solo chi ha la leva fa girare i rulli.</span>
    </div>
  </div>`
}

const SOCK_1_SVG = `<svg viewBox="0 0 80 70" aria-hidden="true" class="tuto-polaroid-svg"><rect width="80" height="70" rx="8" fill="#d9f4ff"/><path d="M26 12h18v26l14 10c4 3 4 10-1 13-5 3-12 2-17-2L26 48V12Z" fill="#ff7a72" stroke="#184261" stroke-width="3" stroke-linejoin="round"/><path d="M26 22h18M26 32h18" stroke="#fff" stroke-width="4"/></svg>`

const SOCK_2_SVG = `<svg viewBox="0 0 80 70" aria-hidden="true" class="tuto-polaroid-svg"><rect width="80" height="70" rx="8" fill="#fff2cc"/><path d="M26 12h18v26l14 10c4 3 4 10-1 13-5 3-12 2-17-2L26 48V12Z" fill="#2cc487" stroke="#184261" stroke-width="3" stroke-linejoin="round"/><circle cx="35" cy="24" r="3" fill="#ffe45e"/><circle cx="35" cy="36" r="3" fill="#ffe45e"/><circle cx="48" cy="51" r="3.5" fill="#ffe45e"/></svg>`

const SKETCH_CANVAS_SVG = `<svg viewBox="0 0 180 110" aria-hidden="true" class="tuto-sketch-svg"><rect width="180" height="110" rx="12" fill="#fff" stroke="#a6cde0" stroke-width="3"/><path class="sk-stroke-1" d="M62 84 L70 50 L110 50 L118 84 Z" fill="none" stroke="#0089c4" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path class="sk-stroke-2" d="M68 50 Q90 22 112 50 M114 58 Q134 56 128 76" fill="none" stroke="#f07e16" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`

const AGE_PORTRAIT_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true" class="tuto-age-svg"><rect width="100" height="100" rx="16" fill="#d9f4ff"/><circle cx="50" cy="40" r="21" fill="#ffd9b3" stroke="#164261" stroke-width="3"/><path d="M28 40 C28 18 72 18 72 40 C66 26 34 26 28 40 Z" fill="#6b4b3e"/><path d="M22 92 C24 68 76 68 78 92" fill="#f07c9c" stroke="#164261" stroke-width="3" stroke-linecap="round"/><circle cx="43" cy="39" r="3" fill="#164261"/><circle cx="57" cy="39" r="3" fill="#164261"/><path d="M42 49 Q50 56 58 49" fill="none" stroke="#164261" stroke-width="3" stroke-linecap="round"/></svg>`

const FRAME_1_SVG = `<svg viewBox="0 0 90 62" aria-hidden="true" class="tuto-frame-svg"><rect width="90" height="62" rx="6" fill="#23395d"/><circle cx="45" cy="31" r="18" fill="#ff6b9d" opacity=".8"/><path d="M22 44 Q45 20 68 44" fill="none" stroke="#ffd233" stroke-width="5" stroke-linecap="round"/></svg>`

const FRAME_2_SVG = `<svg viewBox="0 0 90 62" aria-hidden="true" class="tuto-frame-svg"><rect width="90" height="62" rx="6" fill="#23395d"/><rect x="16" y="34" width="58" height="28" fill="#e6f7ff"/><path d="M10 34 Q45 10 80 34 Z" fill="#ff6b9d" stroke="#fff" stroke-width="2"/><circle cx="45" cy="18" r="5" fill="#ffd233"/></svg>`

const FRAME_3_SVG = `<svg viewBox="0 0 90 62" aria-hidden="true" class="tuto-frame-svg"><rect width="90" height="62" rx="6" fill="#82d4ff"/><rect x="18" y="32" width="54" height="30" rx="4" fill="#fff"/><path d="M12 34 Q45 8 78 34 Z" fill="#ff5ca8" stroke="#fff" stroke-width="2.5"/><rect x="38" y="42" width="14" height="20" rx="3" fill="#009cc4"/><circle cx="72" cy="14" r="7" fill="#ffd233"/></svg>`

function renderYearDemo(): string {
  return `<div class="tuto-stage tuto-year" data-demo="year" aria-label="Esempio Indovina l'anno. Evento fittizio Primo pizza-drone nello spazio. Anno vero 2019, due stime equidistanti 2017 e 2021 ottengono gli stessi punti.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('point')}
    <div class="tuto-board">
      <div class="tuto-topic">Primo pizza-drone nello spazio</div>
      <div class="tuto-timeline">
        <div class="tuto-tl-line">
          <span class="tuto-tl-pin is-p1"><b>2017</b><small>−2 anni</small></span>
          <span class="tuto-tl-pin is-target-yr"><b>2019 ★</b><small>Anno vero</small></span>
          <span class="tuto-tl-pin is-p2"><b>2021</b><small>+2 anni</small></span>
        </div>
        <div class="tuto-tl-scale"><span>2010</span><span>2015</span><span>2020</span><span>2025</span></div>
      </div>
      <div class="tuto-verdict-pill">Distanza uguale = stessi punti!</div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen">
        <div class="tuto-ph-title">Che anno era?</div>
        <div class="tuto-ph-field tuto-year-input">2017</div>
        <div class="tuto-ph-btn is-primary is-target">Conferma anno</div>
        <div class="tuto-ph-receipt"><b>✓</b>Anno inviato!</div>
        ${glove('glove-year')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Leggi l’evento e scrivi l’anno a 4 cifre.</span>
      <span class="cap-2">Premi Conferma anno sul telefono.</span>
      <span class="cap-3">Più ti avvicini, più punti fai!</span>
    </div>
  </div>`
}

function renderRollDemo(): string {
  return `<div class="tuto-stage tuto-roll" data-demo="roll" aria-label="Esempio Sfida Rullino. Tema fittizio Il calzino spaiato più epico. Conferma foto sul telefono, poi vota la migliore senza autovoto.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('cheer')}
    <div class="tuto-board">
      <div class="tuto-topic">«Il calzino spaiato più epico»</div>
      <div class="tuto-roll-gallery">
        <div class="tuto-polaroid">
          ${SOCK_1_SVG}
          <b>#1 · Tua foto</b>
        </div>
        <div class="tuto-polaroid is-win">
          ${SOCK_2_SVG}
          <b>#2 · ★ +1 voto</b>
        </div>
      </div>
      <div class="tuto-verdict-pill">Galleria anonima · vietato votarsi!</div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen roll-screen">
        <div class="tuto-ph-chip">1 · Scegli una foto</div>
        <div class="tuto-roll-preview">${SOCK_1_SVG}</div>
        <div class="tuto-ph-btn is-primary is-target">Conferma foto</div>
        <div class="tuto-ph-btn is-pass">Passa</div>
        <div class="tuto-ph-chip is-accent">2 · Vota #2</div>
        ${glove('glove-roll')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Scegli una foto sul tema (o tocca Passa).</span>
      <span class="cap-2">Controlla l’anteprima e premi Conferma foto.</span>
      <span class="cap-3">Vota una foto degli altri.</span>
    </div>
  </div>`
}

function renderSketchDemo(): string {
  return `<div class="tuto-stage tuto-sketch" data-demo="sketch" aria-label="Esempio Un tratto di troppo. Oggetto fittizio Moka spaziale. Disegna una linea continua a turno, l'infiltrato non conosce la parola, poi accusate l'infiltrato.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('point')}
    <div class="tuto-board">
      <div class="tuto-topic">Categoria: Oggetti · «Moka spaziale»</div>
      <div class="tuto-sketch-wrap">
        ${SKETCH_CANVAS_SVG}
        <div class="tuto-sketch-roles">
          <span class="sk-role-ok">Disegnatore<br><small>Vede la parola</small></span>
          <span class="sk-role-bad">Infiltrato<br><small>Vede la categoria</small></span>
        </div>
      </div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen sketch-screen">
        <div class="tuto-ph-chip">1 · Il tuo turno</div>
        <div class="tuto-ph-btn is-primary is-target-sk1">Conferma tratto</div>
        <div class="tuto-ph-chip is-accent">2 · Accusa l’infiltrato</div>
        <div class="tuto-ph-row">
          <span class="tuto-ph-btn">A</span>
          <span class="tuto-ph-btn is-no is-target-sk2">B</span>
          <span class="tuto-ph-btn">C</span>
        </div>
        ${glove('glove-sketch')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Tutti sanno la parola tranne l’infiltrato.</span>
      <span class="cap-2">Scopri il ruolo e traccia una linea.</span>
      <span class="cap-3">Discutete e accusate l’infiltrato!</span>
    </div>
  </div>`
}

function renderAgeDemo(): string {
  return `<div class="tuto-stage tuto-age" data-demo="age" aria-label="Esempio Indovina l'età. Personaggio fittizio Zia Pina, etichetta Età nella foto. Blocca subito per il 100% oppure attendi l'indizio per l'80%.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('point')}
    <div class="tuto-board">
      <div class="tuto-topic">Età nella foto · Zia Pina</div>
      <div class="tuto-age-layout">
        <div class="tuto-age-portrait">${AGE_PORTRAIT_SVG}</div>
        <div class="tuto-age-steps">
          <span class="ag-1">${LOCK_SVG} Passo 1 · <b>100%</b><small>Blocca subito</small></span>
          <span class="ag-2">Passo 2 · <b>80%</b><small>Indizio: «Laurea»</small></span>
        </div>
      </div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen age-screen">
        <div class="tuto-ph-title">Età nella foto</div>
        <div class="tuto-age-dial">
          <span>20–24</span>
          <span class="is-sel">25–29</span>
          <span>30–34</span>
        </div>
        <div class="tuto-ph-btn is-primary is-target">Blocca fascia</div>
        <div class="tuto-ph-receipt"><b>✓</b>Bloccata!</div>
        ${glove('glove-age')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Quanti anni aveva nella foto?</span>
      <span class="cap-2">Blocca subito per il 100% dei punti…</span>
      <span class="cap-3">…o attendi l’indizio (max 80%)!</span>
    </div>
  </div>`
}

function renderFramesDemo(): string {
  return `<div class="tuto-stage tuto-frames" data-demo="frames" aria-label="Esempio Fotogrammi. Opera inventata Avventura sul tetto di gelatina. Tre fotogrammi progressivi: prima indovini, più punti prendi.">
    <span class="tuto-badge">ESEMPIO</span>
    ${host('cheer')}
    <div class="tuto-board">
      <div class="tuto-topic">Indizio 1 → 2 → 3</div>
      <div class="tuto-frames-row">
        <div class="tuto-frame-card fr-1">${FRAME_1_SVG}<b>1 · 100%</b></div>
        <div class="tuto-frame-card fr-2">${FRAME_2_SVG}<b>2 · 67%</b></div>
        <div class="tuto-frame-card fr-3">${FRAME_3_SVG}<b>3 · 33%</b></div>
      </div>
      <div class="tuto-verdict-pill fr-verdict">«Avventura sul tetto di gelatina»</div>
    </div>
    <div class="tuto-phone">
      <div class="tuto-screen">
        <div class="tuto-ph-chip">1 tentativo a foto</div>
        <div class="tuto-ph-title">Che opera è?</div>
        <div class="tuto-ph-field">Tetto di gelatina</div>
        <div class="tuto-ph-btn is-primary is-target">Invia titolo</div>
        <div class="tuto-ph-receipt"><b>✓</b>Indovinato!</div>
        ${glove('glove-frames')}
      </div>
    </div>
    <div class="tuto-caption-bar" role="status">
      <span class="cap-1">Indizio 1: riconosci il dettaglio?</span>
      <span class="cap-2">Indizio 2: l’immagine si allarga!</span>
      <span class="cap-3">Prima indovini, più punti fai!</span>
    </div>
  </div>`
}

export function renderTutorialDemo(id: LessonId): string {
  switch (id) {
    case 'price':
      return renderPriceGuideDemo()
    case 'higher':
      return renderHigherDemo()
    case 'cups':
      return renderCupsDemo()
    case 'takes':
      return renderTakesDemo()
    case 'herd':
      return renderHerdDemo()
    case 'hues':
      return renderHuesDemo()
    case 'song':
      return renderSongDemo()
    case 'year':
      return renderYearDemo()
    case 'roll':
      return renderRollDemo()
    case 'sketch':
      return renderSketchDemo()
    case 'age':
      return renderAgeDemo()
    case 'frames':
      return renderFramesDemo()
    case 'chests':
      return renderChestsDemo()
    case 'bandSlot':
      return renderBandSlotDemo()
  }
}

export function lessonBody(id: LessonId, recall: boolean) {
  const lesson = GAME_TUTORIAL_SLOTS[id]
  const icon = GAME_ICONS[id]
  if (recall) {
    return `<div class="lesson-body lesson-recall">
      ${icon ? `<img alt="" src="${icon}">` : ''}
      <article>
        <h2>${lesson?.recall ?? ''}</h2>
        ${lesson?.gestureHint ? `<span class="tuto-gesture-pill">${lesson.gestureHint}</span>` : ''}
      </article>
    </div>`
  }
  return renderTutorialDemo(id)
}

export function guide(id: LessonId) {
  const lesson = GAME_TUTORIAL_SLOTS[id] ?? GAME_TUTORIAL_SLOTS.higher!
  return `${head('Come si gioca?', 'Regole')}
  <div class="guide-page"><nav>${(Object.keys(GAME_TUTORIAL_SLOTS) as LessonId[])
    .map(
      (k) =>
        `<button data-action="lesson" data-id="${k}" aria-pressed="${id === k}">${LESSON_NAMES[k]}</button>`,
    )
    .join('')}</nav>
  <div class="guide-sheet guide-demo-sheet">
    <div class="guide-sheet-head"><strong>${LESSON_NAMES[id]}</strong>${lesson.gestureHint ? `<span class="tuto-gesture-pill">${lesson.gestureHint}</span>` : ''}</div>
    ${lessonBody(id, false)}
  </div></div>
  <footer class="dock"><button class="btn" data-action="back-home">${symbol('back')} Indietro</button><span>${lesson.headline} ${lesson.steps.join(' ')}</span></footer>`
}
