/** Authoring-time checks; rendering must still escape and sanitize independently. */
export function validateArticleEditorialMarkdown(markdown: string): string[] {
  const problems: string[] = []
  if (!markdown.trim()) problems.push('Article body is empty')
  const fences = markdown.match(/^\s*\`\`\`/gm)?.length ?? 0
  if (fences % 2 !== 0) problems.push('Unclosed fenced code block')
  const links = /!?\[[^\]\n]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g
  for (const match of markdown.matchAll(links)) {
    const destination = (match[1] ?? '').trim()
    let safeExternal = false
    if (/^https:\/\//i.test(destination)) {
      try {
        const parsed = new URL(destination)
        safeExternal = parsed.protocol === 'https:' && !!parsed.hostname &&
          !parsed.username && !parsed.password && !/[\\u0000-\\u001f\\u007f]/.test(destination)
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
