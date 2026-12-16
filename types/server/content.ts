import type { PublicRecord, PublicationStatus } from '../discovery.ts'
import type { PracticeQuestion } from '../practice.ts'

/** Private authoring data; never use the definition as a browser question DTO. */
export interface PracticeDefinition extends PracticeQuestion {
  answer: string[]
  explanation: string
}

export interface ContentRecord extends PublicRecord {
  id?: string
  markdown?: string
  assetId?: string
  practice?: PracticeDefinition[]
  modulePosition?: number
  lessonPosition?: number
  moduleTitle?: string
  language?: string
  level?: string
  startsAt?: string
  endsAt?: string
  timeZone?: string
  format?: string
  publishedAt?: string
  cancelled?: boolean
  solutionMarkdown?: string
  notesMarkdown?: string
}

export interface ContentModule {
  id: string
  title: string
  publication: PublicationStatus
  lessons: ContentRecord[]
}

export interface CourseRecord extends ContentRecord { modules: ContentModule[] }

export interface DownloadableAsset { filename: string; mime: string; text: string }
export interface ReferenceAsset extends DownloadableAsset { id: string }

export interface ContentPackage {
  articles: ContentRecord[]
  courses: CourseRecord[]
  careers: ContentRecord[]
  projects: ContentRecord[]
  webinars: ContentRecord[]
  resources: ContentRecord[]
  assets: ReferenceAsset[]
}

/** Retained D004 reference fixture / adapter shape. */
export interface ReferenceSection {
  title: string
  paragraphs: readonly string[]
  table?: { headers: readonly string[]; rows: readonly (readonly string[])[] }
}
export interface ReferenceModule { title: string; lessons: readonly string[] }
export interface ReferenceRecord extends PublicRecord {
  body: readonly string[]
  markdown?: string
  download?: string
  sections?: readonly ReferenceSection[]
  modules?: readonly ReferenceModule[]
}
