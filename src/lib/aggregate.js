/** Ordena [{ label, value }] de mayor a menor y agrupa la cola en una fila "Otros" (isOther). */
export function topWithOther(entries, limit, otherLabel) {
  const sorted = [...entries].sort((a, b) => b.value - a.value)
  if (sorted.length <= limit) return sorted
  const head = sorted.slice(0, limit)
  const rest = sorted.slice(limit).reduce((sum, item) => sum + item.value, 0)
  return [...head, { label: otherLabel, value: rest, isOther: true }]
}

/** Comparador de versiones semánticas ("3.10.0" > "3.9.2"), de mayor a menor. */
export function compareVersionsDesc(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0)
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pb[i] ?? 0) - (pa[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}
