export interface ArticleOutlineHeading {
  level: 2 | 3
  title: string
  anchor: string
}

/** Stable, unique anchors for editorial metadata. Ignores fenced code. */
export function articleOutline(markdown: string): ArticleOutlineHeading[] {
  const result: ArticleOutlineHeading[] = []
  const used = new Map<string, number>()
  let fence: string | null = null
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const opening = /^\s{0,3}(`{3,}|~{3,})/.exec(line)
    if (opening) {
      const marker = opening[1] ?? ''
      if (!fence) fence = marker
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null
      continue
    }
    if (fence) continue
    const match = /^\s{0,3}(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line)
    if (!match) continue
    const title = (match[2] ?? '').trim()
    if (!title) continue
    const slug = title.normalize('NFKD').toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim().replace(/[\s-]+/g, '-').slice(0,100) || 'section'
    const count = (used.get(slug) ?? 0) + 1
    used.set(slug, count)
    result.push({level: match[1]?.length === 2 ? 2 : 3,title,anchor: count === 1 ? slug : slug + '-' + count})
  }
  return result
}
