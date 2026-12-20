import type { SearchType, SectionKey, SupportingPageKey } from './navigation.ts'
import type { BreadcrumbItem, WebinarStatus } from './discovery.ts'
import type { PracticeQuestion } from './practice.ts'

export type IllustrationConcept = 'finance' | 'marketing' | 'technology'
export type IconButtonName = 'search' | 'menu' | 'close' | 'arrow' | 'download' | 'play' | 'expand'
export type IconName = IconButtonName | IllustrationConcept | 'profile' | 'people' | 'careers' | 'learning' | 'success' | 'warning' | 'error' | 'information'
export type IconWeight = 'regular' | 'bold' | 'duotone'
export type FeedbackState = 'loading' | 'empty' | 'error' | 'success'
export type ContainerWidth = 'standard' | 'full' | 'focused' | 'reading' | 'classroom' | 'dialog'
export type ButtonVariant = 'primary' | 'secondary' | 'neutral' | 'text'
export type ButtonSize = 'compact' | 'standard' | 'prominent'

export interface ReferenceBodyProps { markdown: string; showContents?: boolean }
export interface ReferenceInlineProps { text: string; sources?: import('./markdown.ts').SourceEntry[]; sourcePrefix?: string }
export interface ArticleTileProps {
  item: import('./discovery.ts').PublicResult
  detail?: import('./discovery.ts').DirectoryDetail
  lead?: boolean
  compact?: boolean
}
export interface PracticeProps { publicId: string; questions: PracticeQuestion[] }
export interface IllustrationProps { concept: IllustrationConcept }
export interface SectionDirectoryProps { section: SectionKey }
export interface ContentDetailProps extends SectionDirectoryProps { lesson?: boolean }
export interface SupportingPageProps { page: SupportingPageKey }
export interface SectionProps { headingId: string; title: string; description?: string; headingLevel?: 'h1' | 'h2' }
export interface BreadcrumbProps { items: readonly BreadcrumbItem[] }
export interface CardProps { highlight?: boolean; compact?: boolean }
export interface ContainerProps { width?: ContainerWidth }
export interface IconProps { name: IconName; size?: number; weight?: IconWeight }
export interface IconButtonProps { name: IconButtonName; label: string; pressed?: boolean }
export interface ButtonProps {
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  loading?: boolean
  pressed?: boolean
  type?: 'button' | 'submit' | 'reset'
}
export interface FeedbackProps { state: FeedbackState; message: string }
export interface FeedbackEvents { retry: [] }
export interface DialogProps { title: string; titleId: string }
export interface DialogHandle { open: () => void; close: () => void }
export interface Topic { name: string; description: string; icon: IllustrationConcept; tone: 'teal' | 'amber' | 'violet' }
export interface TopicCardProps { topic: Topic; selected: boolean }
export interface TopicCardEvents { select: [] }
export interface ErrorPageProps { error: { statusCode?: number; statusMessage?: string } }

/** One contextual action for the closing section immediately before the footer. */
export interface ClosingCtaContent {
  title: string
  description: string
  label: string
  to: string
}
export interface ClosingCtaProps { content?: ClosingCtaContent }

/** Shared discovery field for global and in-context catalogue searches. */
export interface SearchFieldProps {
  id: string
  label: string
  placeholder: string
  modelValue: string
  mode: 'header' | 'catalogue'
  scope?: SectionKey
  contentType?: SearchType | ''
  category?: string
  eventStatus?: WebinarStatus | ''
}
export interface SearchFieldEvents {
  'update:modelValue': [value: string]
  submit: []
  activate: []
}
export interface SearchSuggestion {
  title: string
  url: string
  kind: string
}
