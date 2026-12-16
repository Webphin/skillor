import type { Prisma, PrismaClient } from '@prisma/client'
import type { PublicRecord } from '../discovery.ts'
import type { PracticeDefinition, ReferenceRecord } from './content.ts'

export type DatabaseClient = Prisma.TransactionClient
export interface PrismaGlobal { prisma?: PrismaClient }

export interface ContentDetailRow {
  markdown: string
  assetId: string | null
  practice?: PracticeDefinition[]
  language?: string
  level?: string
  startsAt?: string
  endsAt?: string
  timeZone?: string
  format?: string
  solutionMarkdown?: string
  notesMarkdown?: string
  cancelled?: boolean
}
export interface ReferencePayloadRow { payload: PublicRecord }
export interface ReferenceMarkdownRow { payload: ReferenceRecord; markdown: string }
