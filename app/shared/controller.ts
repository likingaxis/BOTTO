export const colors = [
  ['Oceano', '#006899'], ['Lamponi', '#b8295a'], ['Prato', '#247333'], ['Uva', '#7145b3'],
  ['Arancia', '#ae4900'], ['Laguna', '#007368'], ['Ciliegia', '#b22b28'], ['Indaco', '#414fb0'],
] as const

export function playerInk(player: { name: string; color?: number }) {
  const fallback = Array.from(player.name).reduce((sum, c) => sum + c.charCodeAt(0), 0) % colors.length
  return (colors[player.color ?? fallback] ?? colors[0])[1]
}

// Ordine stabile anche per le date. I valori sul filo restano higher/lower.
export function higherLabels(metric: string): [string, string] {
  if (/^anno\b|anno di\b|brevetto/i.test(metric)) return ['Dopo', 'Prima']
  if (/velocit/i.test(metric)) return ['Più veloce', 'Più lento']
  if (/acqua/i.test(metric) && /%|percent/i.test(metric)) return ['Più acqua', 'Meno acqua']
  if (/calori|kcal/i.test(metric)) return ['Più calorie', 'Meno calorie']
  if (/lunghezza/i.test(metric)) return ['Più lungo', 'Più corto']
  return ['Più alto', 'Più basso']
}
