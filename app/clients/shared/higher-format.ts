export interface HigherMetricDisplay {
  tvQuestion: string
  shortMetric: string
  unit: string
  isYear: boolean
  periodBadge: string | null
}

function cleanParens(raw: string): string {
  return raw
    .replace(/\s*\((?:demo|esempio(?:\s+dimostrativo)?)\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Conserva il periodo sulla TV SOLO quando cambia davvero il senso del confronto
 * (es. «2025», «Italia · Dicembre»), rimuovendo note editoriali/fonti spostate in Regia.
 */
export function extractMeaningfulPeriod(periodLabel?: string | null): string | null {
  if (!periodLabel) return null
  const cleaned = cleanParens(periodLabel)
  if (!cleaned) return null

  if (
    /^(dati|stime|statistiche|lista|aggiornamento|fonte|fonti|archivio|rilevazione|verifica)\b/i.test(
      cleaned,
    ) ||
    /verificat|wikipedia|usda|fao|onu|ico|etichetta|consolidat|dimostrativ|box office|nutrizional|zoologic|anatomic|biologic|archeologic|astronomic|scientific/i.test(
      cleaned,
    )
  ) {
    return null
  }
  return cleaned
}

function extractUnitFromParens(metricLabel: string): string | null {
  const matches = [...metricLabel.matchAll(/\(([^)]+)\)/g)]
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const inside = matches[i]?.[1]?.trim() ?? ''
    if (!inside || /^(demo|esempio|verifica)/i.test(inside)) continue
    const lower = inside.toLowerCase()
    if (lower === 'milioni $' || lower === 'milioni di $') return 'mln $'
    if (lower === 'milioni €' || lower === 'milioni di €') return 'mln €'
    if (lower === 'milioni di km²' || lower === 'milioni km²') return 'mln km²'
    if (lower === 'milioni') return 'mln'
    if (lower === 'miliardi') return 'mld'
    return inside
  }
  return null
}

export function describeHigherMetric(
  metricLabel: string,
  periodLabel?: string | null,
): HigherMetricDisplay {
  const raw = metricLabel.trim()
  const lower = raw.toLowerCase()
  const periodBadge = extractMeaningfulPeriod(periodLabel)

  if (/copie/.test(lower) && /milion/.test(lower)) {
    return { tvQuestion: 'Quale ha venduto più copie?', shortMetric: 'Copie vendute', unit: 'mln', isYear: false, periodBadge }
  }
  if (/console/.test(lower) && /milion/.test(lower)) {
    return { tvQuestion: 'Quale console ha venduto di più?', shortMetric: 'Console vendute', unit: 'mln', isYear: false, periodBadge }
  }
  if (/iscritti/.test(lower) && /youtube/.test(lower)) {
    return { tvQuestion: 'Chi ha più iscritti su YouTube?', shortMetric: 'Iscritti YouTube', unit: /milion/.test(lower) ? 'mln' : 'iscritti', isYear: false, periodBadge }
  }
  if (/incasso/.test(lower) && /botteghino/.test(lower)) {
    return { tvQuestion: 'Quale ha incassato di più al botteghino?', shortMetric: 'Incasso mondiale', unit: extractUnitFromParens(raw) ?? 'mln $', isYear: false, periodBadge }
  }
  if (/budget di produzione/.test(lower)) {
    return { tvQuestion: 'Quale ha avuto il budget più alto?', shortMetric: 'Budget di produzione', unit: extractUnitFromParens(raw) ?? 'mln $', isYear: false, periodBadge }
  }
  if (/costo|budget|prezzo/.test(lower)) {
    return { tvQuestion: 'Quale è costato di più?', shortMetric: 'Costo stimato', unit: extractUnitFromParens(raw) ?? 'mln $', isYear: false, periodBadge }
  }
  if (/episod/.test(lower)) {
    return { tvQuestion: 'Quale ha più episodi?', shortMetric: 'Episodi trasmessi', unit: 'episodi', isYear: false, periodBadge }
  }
  if (/calori|kcal/.test(lower)) {
    return { tvQuestion: 'Quale ha più calorie per 100 g?', shortMetric: 'Calorie per 100 g', unit: 'kcal', isYear: false, periodBadge }
  }
  if (/zuccher/.test(lower)) {
    return { tvQuestion: 'Quale contiene più zuccheri?', shortMetric: 'Zuccheri per 100 g', unit: 'g', isYear: false, periodBadge }
  }
  if (/acqua/.test(lower) && /%|percent/.test(lower)) {
    return { tvQuestion: 'Quale contiene più acqua?', shortMetric: 'Contenuto d’acqua', unit: '%', isYear: false, periodBadge }
  }
  if (/lunghezza/.test(lower)) {
    return { tvQuestion: 'Quale è più lungo?', shortMetric: 'Lunghezza', unit: extractUnitFromParens(raw) ?? 'km', isYear: false, periodBadge }
  }
  if (/velocit/.test(lower) && /acqua/.test(lower)) {
    return { tvQuestion: 'Quale è più veloce in acqua?', shortMetric: 'Velocità in acqua', unit: extractUnitFromParens(raw) ?? 'km/h', isYear: false, periodBadge }
  }
  if (/velocit/.test(lower)) {
    return { tvQuestion: 'Quale è più veloce?', shortMetric: 'Velocità massima', unit: extractUnitFromParens(raw) ?? 'km/h', isYear: false, periodBadge }
  }
  if (/morso/.test(lower)) {
    return { tvQuestion: 'Quale ha il morso più forte?', shortMetric: 'Forza del morso', unit: extractUnitFromParens(raw) ?? 'PSI', isYear: false, periodBadge }
  }
  if (/denti/.test(lower)) {
    return { tvQuestion: 'Quale ha più denti?', shortMetric: 'Numero di denti', unit: 'denti', isYear: false, periodBadge }
  }
  if (/\bossa\b/.test(lower)) {
    return { tvQuestion: 'Quale ha più ossa?', shortMetric: 'Numero di ossa', unit: 'ossa', isYear: false, periodBadge }
  }
  if (/peso/.test(lower)) {
    return { tvQuestion: 'Quale pesa di più?', shortMetric: 'Peso medio', unit: extractUnitFromParens(raw) ?? 'kg', isYear: false, periodBadge }
  }
  if (/sonno/.test(lower)) {
    return { tvQuestion: 'Quale dorme più ore al giorno?', shortMetric: 'Ore di sonno', unit: 'ore', isYear: false, periodBadge }
  }
  if (/muscol/.test(lower)) {
    return { tvQuestion: 'Quale ha più muscoli?', shortMetric: 'Numero di muscoli', unit: 'muscoli', isYear: false, periodBadge }
  }
  if (/popolazione/.test(lower)) {
    return {
      tvQuestion: 'Quale ha una popolazione maggiore?',
      shortMetric: 'Popolazione',
      unit: /miliard/.test(lower) ? 'mld' : /milion/.test(lower) ? 'mln' : (extractUnitFromParens(raw) ?? 'ab.'),
      isYear: false,
      periodBadge,
    }
  }
  if (/anno di invenzione|brevetto/.test(lower)) {
    return { tvQuestion: 'Quale è più recente? (anno più alto)', shortMetric: 'Anno di invenzione', unit: 'anno', isYear: true, periodBadge }
  }
  if (/anno di (fondazione|creazione|nascita|uscita)/.test(lower) || /^anno\b/.test(lower)) {
    return { tvQuestion: 'Quale è più recente? (anno più alto)', shortMetric: 'Anno', unit: 'anno', isYear: true, periodBadge }
  }
  if (/superficie/.test(lower)) {
    return {
      tvQuestion: 'Quale ha una superficie maggiore?',
      shortMetric: 'Superficie',
      unit: extractUnitFromParens(raw) ?? (/milion/.test(lower) ? 'mln km²' : 'km²'),
      isYear: false,
      periodBadge,
    }
  }
  if (/caffè/.test(lower)) {
    return { tvQuestion: 'Dove si beve più caffè a testa?', shortMetric: 'Caffè pro capite', unit: extractUnitFromParens(raw) ?? 'kg/anno', isYear: false, periodBadge }
  }
  if (/isole/.test(lower)) {
    return { tvQuestion: 'Quale ha più isole?', shortMetric: 'Isole e isolotti', unit: 'isole', isYear: false, periodBadge }
  }
  if (/piramid/.test(lower)) {
    return { tvQuestion: 'Quale ha più piramidi?', shortMetric: 'Piramidi antiche', unit: 'piramidi', isYear: false, periodBadge }
  }
  if (/unesco/.test(lower)) {
    return { tvQuestion: 'Quale ha più siti UNESCO?', shortMetric: 'Siti UNESCO', unit: 'siti', isYear: false, periodBadge }
  }
  if (/ricerche/.test(lower)) {
    return { tvQuestion: 'Quale è più cercato?', shortMetric: 'Indice ricerche', unit: 'pt', isYear: false, periodBadge }
  }

  const cleanMetric = cleanParens(raw) || 'Confronto'
  const fallbackUnit =
    extractUnitFromParens(raw) ??
    (/miliard/.test(lower) ? 'mld' : /milion/.test(lower) ? 'mln' : /%/.test(lower) ? '%' : 'pt')

  return {
    tvQuestion: `${cleanMetric}: quale è più alto?`,
    shortMetric: cleanMetric.replace(/\s*\([^)]*\)\s*/g, '').trim() || cleanMetric,
    unit: fallbackUnit,
    isYear: false,
    periodBadge,
  }
}

export function formatHigherNumber(value: number, isYear: boolean): string {
  if (isYear) return String(Math.round(value))
  return value.toLocaleString('it-IT', { maximumFractionDigits: 2 })
}

export function formatHigherValueText(value: number, metricLabel: string): string {
  const info = describeHigherMetric(metricLabel)
  const num = formatHigherNumber(value, info.isYear)
  if (info.isYear) return `Anno ${num}`
  if (info.unit === '%') return `${num}%`
  return `${num} ${info.unit}`
}

export function formatHigherValueHtml(value: number, metricLabel: string): string {
  const info = describeHigherMetric(metricLabel)
  const num = formatHigherNumber(value, info.isYear)
  if (info.isYear) {
    return `<span class="higher-val-unit is-prefix">Anno</span><span class="higher-val-num">${num}</span>`
  }
  if (info.unit === '%') {
    return `<span class="higher-val-num">${num}</span><span class="higher-val-unit is-tight">%</span>`
  }
  return `<span class="higher-val-num">${num}</span><span class="higher-val-unit">${info.unit}</span>`
}
