// D007 editorial reading-time estimate. This is content metadata, not user tracking.
// Count readable words from Markdown while excluding code fences and link destinations.
export function estimateReadingMinutes(markdown: string, wordsPerMinute = 225): number {
  const rate = Number.isFinite(wordsPerMinute) && wordsPerMinute > 0 ? wordsPerMinute : 225
  const readable = markdown
    .replace(/\`\`\`[\\s\\S]*?\`\`\`/g, ' ')
    .replace(/!\\[([^\\]]*)\\]\\([^)]*\\)/g, '$1')
    .replace(/\\[([^\\]]+)\\]\\([^)]*\\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\\#*_~|>\\[\\]{}()]/g, ' ')
  const words = readable.match(/[\\p{L}\\p{N}]+(?:['’.-][\\p{L}\\p{N}]+)*/gu)?.length ?? 0
  return Math.max(1, Math.ceil(words / rate))
}
