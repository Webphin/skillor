/** Editorial estimate only; no tracking or analytics. */
export function articleReadingMinutes(markdown: string, wordsPerMinute = 225): number {
  const rate = Number.isFinite(wordsPerMinute) && wordsPerMinute > 0 ? wordsPerMinute : 225
  let fence: string | null = null
  const visible: string[] = []
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (marker) {
      if (!fence) fence = marker
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null
      continue
    }
    if (!fence) visible.push(line)
  }
  const readable = visible.join(' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#*_~|>\[\]{}()]/g, ' ')
  const words = readable.match(/[\p{L}\p{M}\p{N}]+(?:['’.-][\p{L}\p{M}\p{N}]+)*/gu)?.length ?? 0
  return words === 0 ? 0 : Math.max(1, Math.ceil(words / rate))
}
