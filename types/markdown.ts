export type ReferenceBlock =
  | { kind: 'heading'; text: string; id: string; level: 2 | 3 }
  | { kind: 'paragraph'; text: string }
  | { kind: 'image'; alt: string; src: string; caption?: string }
  | { kind: 'list'; items: string[]; ordered?: boolean }
  | { kind: 'code'; text: string; language: string }
  | { kind: 'callout'; text: string }
  | { kind: 'equation'; text: string }
  | { kind: 'table'; headers: string[]; rows: string[][] }

export interface InlineToken {
  kind: 'text' | 'strong' | 'emphasis' | 'code' | 'link' | 'equation'
  text: string
  url?: string
}

export interface ArticleFigure {src:string;alt:string;caption?:string}
