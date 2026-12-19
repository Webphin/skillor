import type { ArticleReference } from '../../types/article-reference.ts'

/** Extract explicit external references only; local navigation is not a citation. */
export function articleReferences(markdown: string): ArticleReference[] {
  const references: ArticleReference[] = []
  const seen = new Set<string>()
  let fence: string | null = null
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (marker) {
      if (!fence) fence = marker
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null
      continue
    }
    if (fence) continue
    for (const match of line.matchAll(/(?<!!)\[([^\]\n]{1,240})\]\((https:\/\/[^\s)]+)\)/g)) {
      const label = (match[1] ?? '').trim()
      const url = match[2] ?? ''
      if (!label || !url || seen.has(url)) continue
      try {
        const parsed = new URL(url)
        if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) continue
      } catch { continue }
      seen.add(url)
      references.push({label,url})
      if (references.length >= 100) return references
    }
  }
  return references
}
