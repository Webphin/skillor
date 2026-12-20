import type { ArticleOutlineHeading } from '../../types/article.ts'
import { referenceBlocks } from './reference-markdown.ts'

/** The outline uses the same heading IDs as the actual reader. */
export function articleOutline(markdown: string): ArticleOutlineHeading[] {
  return referenceBlocks(markdown).flatMap(block =>
    block.kind === 'heading'
      ? [{ level: block.level, title: block.text, anchor: block.id }]
      : [],
  )
}
