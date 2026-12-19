/** Editorial metadata only. No UI dependency and no user activity tracking. */
export function articleReadingMinutes(markdown: string, wordsPerMinute = 225): number {
  const rate = Number.isFinite(wordsPerMinute) && wordsPerMinute > 0 ? wordsPerMinute : 225
  const readable = markdown
    .replace(/\`\`\`[\s\S]*?\`\`\`/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#*_~|>\[\]{}()]/g, ' ')
  const words = readable.match(/[\p{L}\p{M}\p{N}]+(?:['’.-][\p{L}\p{M}\p{N}]+)*/gu)?.length ?? 0
  return Math.max(1, Math.ceil(words / rate))
}
