/** Authoring-time checks; rendering must still escape and sanitize independently. */
export function validateArticleEditorialMarkdown(markdown: string): string[] {
  const problems: string[] = []
  if (!markdown.trim()) problems.push('Article body is empty')
  let fence: string | null = null
  const readable: string[] = []
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (marker) {
      if (!fence) fence = marker
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null
      continue
    }
    if (!fence) readable.push(line)
  }
  if (fence) problems.push('Unclosed fenced code block')
  for (const line of readable) {
    const figure = /^\s*!\[([^\]\n]*)\]\(([^\s)]+)\)/.exec(line)
    if (figure && !(figure[1]??'').trim()) problems.push('Educational image requires descriptive alt text')
  }
  const links = /!?\[[^\]\n]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g
  for (const match of readable.join('\n').matchAll(links)) {
    const destination = (match[1] ?? '').trim()
    let safeExternal = false
    if (/^https:\/\//i.test(destination)) {
      try {
        const parsed = new URL(destination)
        safeExternal = parsed.protocol === 'https:' && !!parsed.hostname &&
          !parsed.username && !parsed.password && !/[\x00-\x1f\x7f]/.test(destination)
      } catch { safeExternal = false }
    }
    if (!safeExternal &&
        !/^\/(?!\/)[a-zA-Z0-9/._?=&%#-]+$/.test(destination) &&
        !/^#[a-zA-Z0-9_-]+$/.test(destination)) {
      problems.push('Unsafe or unsupported Markdown link')
      break
    }
  }
  return problems
}
