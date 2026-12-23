import type { VisualSpec } from '../../types/markdown.ts'

// Each stored instance carries a complete copy of its data and renderer version.
export const templates = [
  { id: 'bars-v1', label: 'Compare non-negative quantities', keywords: 'chart bar comparison' },
  { id: 'matrix-v1', label: 'Compare alternatives in a table', keywords: 'table matrix options' },
] as const

export function visual(source: string): VisualSpec | null {
  try {
    const value = JSON.parse(source)
    const line = (v: unknown) => typeof v === 'string' && v.trim().length > 0 && v.length <= 300
    if (!value || !templates.some(item => item.id === value.renderer)) return null
    if (![value.title, value.unit, value.credit, value.description].every(line)) return null
    if (!Array.isArray(value.rows) || !value.rows.length || value.rows.length > 40) return null
    const labels = new Set<string>()
    for (const row of value.rows) {
      if (!Array.isArray(row) || row.length !== 2 || !line(row[0]) || labels.has(row[0])) return null
      labels.add(row[0])
      if (value.renderer === 'bars-v1') {
        if (!Number.isFinite(row[1]) || row[1] < 0) return null
      } else if (!line(row[1])) return null
    }
    return { renderer: value.renderer, title: value.title, unit: value.unit,
      credit: value.credit, description: value.description, rows: value.rows }
  } catch {
    return null
  }
}
