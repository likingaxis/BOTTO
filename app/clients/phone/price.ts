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

const logo = '<img src="/assets/icons/prezzo.svg" width="56" height="56" alt="">'
export function estimate(
  value: string,
  seconds: number | null,
  error: string | null,
  sending: boolean,
  retry: boolean,
) {
  return `<section class="pr-control">
    <div class="pr-top">${logo}<b>Il prezzo giusto</b><time>${seconds ?? '–'} s</time></div>
    <label for="price-money-input">Quanto chiede il venditore?</label>
    <div class="pr-amount"><input id="price-money-input" type="text" inputmode="decimal" enterkeyhint="done" aria-describedby="pr-hint" placeholder="0,00" value="${escapeHtml(value)}" autocomplete="off" ${sending ? 'readonly' : ''}><span>€</span></div>
    <p id="pr-hint" role="status" class="${error ? 'issue' : ''}">${escapeHtml(error || priceHint(value))}</p>
    <div class="pr-buttons">
      <button type="button" class="btn" id="price-clear-btn" ${sending ? 'disabled' : ''}>Cancella</button>
      <button type="button" class="btn btn-primary" id="price-submit-btn" ${sending ? 'disabled' : ''}>${sending ? 'Invio…' : retry ? 'Riprova' : 'Conferma stima'}</button>
    </div>
  </section>`
}

export function priceMessage(s: Player) {
  if (s.game !== 'price' || s.paused || s.spectator) return ''
  if (s.phase === 'intro' || s.phase === 'finale') {
    return `<section class="pr-control received">${logo}<h2>${s.phase === 'finale' ? 'Gran finale' : 'Il prezzo giusto'}</h2><p>Guarda la foto sulla TV.<br>Al via scrivi il prezzo e conferma.</p></section>`
  }
  if (s.phase === 'open' && s.answered) {
    return `<section role="status" class="pr-control received"><b class="tick">✓</b><h2>Stima ricevuta!</h2><p>Guarda la TV per scoprire il prezzo.</p></section>`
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
  return `<section class="pr-control received" role="status">${logo}
    <h2>${result}</h2>
    <div class="pr-totals">
      <div>La tua stima <b>${out.estimateCents === null ? '—' : formatCentsEur(out.estimateCents)}</b></div>
      <div>Prezzo richiesto <b>${formatCentsEur(out.targetPriceCents)}</b></div>
    </div>
    <strong>+${out.pointsDelta} ${out.pointsDelta === 1 ? 'punto' : 'punti'}</strong>
    ${out.summary.includes('bonus rientro') ? '<p>Incluso il bonus di rientro di 5 punti</p>' : ''}
  </section>`
}
