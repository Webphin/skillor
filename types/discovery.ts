import type { SearchType, SectionKey } from './navigation.ts'
import type { PracticeQuestion } from './practice.ts'

export type PublicationStatus = 'draft' | 'published' | 'archived'
export type ContentVisibility = 'reviewed' | 'development'
export type ContentAccess = 'open' | 'authenticated'
export type WebinarStatus = 'upcoming' | 'previous'

/** Safe published discovery metadata; no protected body or attachment location. */
export interface PublicRecord {
  publishedAt?: string
  minutes?: number
  type: SearchType
  publicId: string
  slug: string
  title: string
  summary: string
  classification: readonly string[]
  publication: PublicationStatus
  visibility: ContentVisibility
  access: ContentAccess
  coursePublicId?: string
  eventStatus?: WebinarStatus
}

export interface SearchRequest {
  order?: 'az' | 'oldest'
  q: string
  type: SearchType | ''
  scope: SectionKey | ''
  page: number
  category?: string
  eventStatus?: WebinarStatus
}

export interface PublicResult {
  type: SearchType
  title: string
  summary: string
  url: string
}

export interface SearchPage {
  items: PublicResult[]
  total: number
  page: number
  pageSize: number
  categories: string[]
}

export interface DirectoryDetail {
  subjects?: string[]
  minutes?: number
  date?: string
  language?: string
  level?: string
  format?: string
  startsAt?: string
  endsAt?: string
  timeZone?: string
  cancelled?: boolean
  eventStatus?: WebinarStatus
  lessons?: number
  modules?: number
}

export interface ScopedSearchPage extends SearchPage {
  directoryDetails: Record<string, DirectoryDetail>
}

export type DiscoverySearchResponse =
  | { status: 'unavailable'; request: SearchRequest }
  | (ScopedSearchPage & { status: 'ready'; request: SearchRequest })

/** One bounded public preview per independent homepage destination. */
export type FeaturedDiscoveryResponse =
  | { status: 'unavailable' }
  | { status: 'ready'; items: PublicResult[] }

export interface DetailRequest {
  section: SectionKey
  publicId: string
  slug: string
  coursePublicId?: string
  courseSlug?: string
}

export interface BreadcrumbItem {
  label: string
  to?: string
}

export interface FoundDetail {
  status: 'found'
  metadata: PublicResult
  breadcrumbs: BreadcrumbItem[]
}

export type DetailResolution =
  | { status: 'not-found' }
  | { status: 'sign-in'; returnTo: string }
  | { status: 'redirect'; location: string }
  | FoundDetail

export interface PublishedModule {
  title: string
  lessons: PublicResult[]
}

/** Public detail projection. Protected content/feedback is included only after server authorization. */
export interface ReviewDetailPayload {
  taxonomy?: ArticleTaxonomy
  editorial?: DirectoryDetail
  suggestions?: Record<string, DirectoryDetail>
  markdown: string
  body: string[]
  related: PublicResult[]
  modules: PublishedModule[]
  previous: PublicResult | null
  next: PublicResult | null
  download: boolean
  eventStatus: WebinarStatus | null
  startsAt: string | null
  endsAt: string | null
  timeZone: string | null
  language: string | null
  level: string | null
  format: string | null
  cancelled: boolean
  hasSolution: boolean
  solutionMarkdown: string
  notesMarkdown: string
  hasPractice: boolean
  questions: PracticeQuestion[]
  illustration: 'finance' | 'marketing' | null
}

export interface ReviewDetail extends FoundDetail, ReviewDetailPayload {
  registrationAvailable: boolean
  registered: boolean
}

export type DiscoveryDetailResponse = DetailResolution | ReviewDetail

export interface ArticleTaxonomy {
  subjects: string[]
  tags: string[]
  format?: string
  children: ArticleSubdivision[]
  valid: boolean
}
export interface ArticleSubdivision {
  parent?: string
  name?: string
  invalid: boolean
}
