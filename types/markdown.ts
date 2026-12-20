export type ReferenceBlock =
  | { kind: 'heading'; text: string; id: string; nested: boolean }
  | { kind: 'figure'; alt: string; src: string; caption: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[]; ordered?: boolean }
  | { kind: 'code'; text: string; language: string }
  | { kind: 'callout'; text: string }
  | { kind: 'equation'; text: string }
  | { kind: 'table'; headers: string[]; rows: string[][] }

export interface InlineToken {
  kind: 'citation' | 'text' | 'strong' | 'emphasis' | 'code' | 'link' | 'equation'
  text: string
  url?: string
}

export interface SourceEntry { key: string; label: string; url?: string }
