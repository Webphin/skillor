import type { SourceEntry } from '../../types/markdown.ts'

export function duration(text: string) {
  return Math.max(1, Math.ceil((text.trim().match(/\S+/gu)?.length ?? 0) / 220))
}

export function permittedLink(value: string) {
  if (/^\/(?!\/)[\w./?=#&%-]+$/.test(value)) return true
  if (!/^https:\/\//i.test(value) || /[\s\\]/.test(value)) return false
  try {
    const target = new URL(value)
    return !target.username && !target.password && Boolean(target.hostname)
  } catch {
    return false
  }
}

// Source keys survive reordering. Numbers reflect first use in the current edition.
export function edition(markdown: string) {
  const sources = new Map<string, SourceEntry>()
  const cited: string[] = []
  const problems: string[] = []
  const lines: string[] = []
  let fence = ''
  for (const line of markdown.split(/\r?\n/)) {
    const marker = line.trim().match(/^(`{3,}|~{3,})/)?.[1]
    if (marker && !fence) fence = marker
    else if (marker && marker[0] === fence[0] && marker.length >= fence.length && marker === line.trim()) fence = ''
    if (marker || fence) { lines.push(line); continue }
    const entry = /^\[\^([\w-]+)\]:\s+(.+)$/.exec(line)
    if (entry?.[1] && entry[2]) {
      const [label, url, ...extra] = entry[2].split(' | ').map(part => part.trim())
      if (!label || extra.length || sources.has(entry[1]) || (url && !permittedLink(url))) {
        problems.push('Invalid or duplicate source ' + entry[1])
      } else sources.set(entry[1], { key: entry[1], label, url })
      continue
    }
    const prose = line.replace(/`[^`]*`/g, '')
    for (const match of prose.matchAll(/\[\^([\w-]+)\]/g)) {
      if (match[1] && !cited.includes(match[1])) cited.push(match[1])
    }
    for (const match of prose.matchAll(/(!?)\[([^\]]*)\]\(([^)]*)\)/g)) {
      if (!permittedLink(match[3] ?? '')) problems.push('Invalid link')
      if (match[1] && !match[2]?.trim()) problems.push('Missing image description')
    }
    lines.push(line)
  }
  if (fence) problems.push('Unclosed code block')
  const references = cited.flatMap(key => {
    const source = sources.get(key)
    if (!source) problems.push('Missing source ' + key)
    return source ? [source] : []
  })
  const further = [...sources.values()].filter(source => !cited.includes(source.key))
  return { text: lines.join('\n'), references, further, problems }
}

// Preserve the existing text-array storage and keep facets specific to Articles.
export function classify(labels: readonly string[]) {
  const subjects = labels.filter(label => !/^(tag:|format:|child:)/.test(label))
  const tags = labels.filter(label => label.startsWith('tag:')).map(label => label.slice(4))
  const formats = labels.filter(label => label.startsWith('format:')).map(label => label.slice(7))
  const children = labels.filter(label => label.startsWith('child:')).map(label => {
    const [parent, name, ...rest] = label.slice(6).split('/')
    return { parent, name, invalid: Boolean(rest.length || !parent || !subjects.includes(parent) || !name?.trim()) }
  })
  const valid = subjects.length > 0 && formats.length <= 1 && [...tags, ...formats].every(label => label.trim()) &&
    children.every(child => !child.invalid)
  return { subjects, tags, format: formats[0], children, valid }
}
