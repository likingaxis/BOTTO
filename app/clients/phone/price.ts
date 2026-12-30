import { formatCentsEur, parseEuroInputToCents } from '../../games/price/public.js'
import { escapeHtml } from '../shared/socket.js'
import type { Snapshot } from '../../shared/contracts.js'
import './price.css'

type Player = Extract<Snapshot, { role: 'player' }>
export function priceHint(value: string) {
  const n = parseEuroInputToCents(value)
  if (!value.trim()) return 'Puoi usare la virgola o il punto.'
  return n === null
    ? 'Inserisci un prezzo valido, ad esempio 39,90.'
    : 'Stai per inviare ' + formatCentsEur(n)
}

export function estimate(
  value: string,
  seconds: number | null,
  error: string | null,
  sending: boolean,
  retry: boolean,
) {
  return `<section class="pr-control">
    <div class="higher-card-top"><span class="higher-metric-kicker">La tua stima</span><time data-countdown class="higher-phone-timer tabular">${seconds ?? '–'} s</time></div>
    <label for="price-money-input">Quanto chiede il venditore?</label>
    <div class="pr-amount"><input id="price-money-input" type="text" inputmode="decimal" enterkeyhint="done" aria-describedby="pr-hint" placeholder="0,00" value="${escapeHtml(value)}" autocomplete="off" ${sending ? 'readonly' : ''}><span>€</span></div>
    <p id="pr-hint" role="status" class="${error ? 'issue' : ''}">${escapeHtml(error || priceHint(value))}</p>
    <div class="pr-buttons">
      <button type="button" class="btn" id="price-clear-btn" ${sending ? 'disabled' : ''}>Cancella</button>
      <button type="button" class="btn higher-choice-btn is-up" id="price-submit-btn" ${sending ? 'disabled' : ''}>${sending ? 'Invio…' : retry ? 'Riprova' : 'Conferma stima'}</button>
    </div>
  </section>`
}

export function priceMessage(s: Player) {
  if (s.game !== 'price' || s.paused || s.spectator) return ''
  if (s.phase === 'intro' || s.phase === 'finale') {
    return `<section class="higher-outcome-head bay-sent"><h2 class="higher-outcome-title">${s.phase === 'finale' ? 'Gran finale' : 'Dimostrazione'}</h2><p>Guarda la foto sulla TV.<br>Al via scrivi il prezzo e conferma.</p></section>`
  }
  if (s.phase === 'locked' && !s.answered) {
    return `<section class="higher-outcome-head bay-sent"><h2 class="higher-outcome-title">Tempo scaduto</h2><p>Scopri il prezzo sulla TV.</p></section>`
  }
  if ((s.phase === 'open' || s.phase === 'locked') && s.answered) {
    return `<section role="status" class="higher-outcome-head bay-sent"><div class="higher-outcome-badge">✓</div><h2 class="higher-outcome-title">Stima ricevuta!</h2><p>Guarda la TV per scoprire il prezzo.</p></section>`
  }
  const out = s.lastOutcome
  if (s.phase !== 'reveal' || out?.game !== 'price' || out.targetPriceCents == null) return ''
  const diff = out.estimateCents === null ? null : out.estimateCents - out.targetPriceCents
  const result =
    diff === null
      ? 'Tempo scaduto'
      : diff === 0
        ? 'Prezzo esatto!'
        : formatCentsEur(Math.abs(diff)) + (diff > 0 ? ' in più' : ' in meno')
  return `<section class="higher-outcome-head bay-score" role="status">
    <div class="higher-outcome-badge ${out.pointsDelta ? 'is-correct' : 'is-missed'}">${out.pointsDelta ? '<img src="/assets/icons/party/star.webp" alt="">' : '–'}</div>
    <h2 class="higher-outcome-title">${result}</h2>
    <div class="higher-points-pill tabular ${out.pointsDelta ? 'is-win' : 'is-zero'}">+${out.pointsDelta} ${out.pointsDelta === 1 ? 'punto' : 'punti'}</div>
    <p class="pr-totals">Prezzo richiesto · ${formatCentsEur(out.targetPriceCents)}</p>
    ${out.summary.includes('bonus rientro') ? '<p>Incluso il bonus di rientro di 5 punti</p>' : ''}
  </section>`
}
