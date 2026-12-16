// Client-safe practice contracts. Answer keys belong in types/server/content.ts.
export type PracticeKind = 'single' | 'multiple' | 'numeric'
export interface PracticeQuestion {
  id: string
  kind: PracticeKind
  prompt: string
  stimulus?: string
  options?: string[]
}
export interface PracticeFeedback {
  correct: boolean
  explanation: string
}
export interface PracticeCheckRequest {
  publicId: string
  questionId: string
  response: string[]
}
