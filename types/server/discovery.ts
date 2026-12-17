import type { DetailRequest, DetailResolution, DirectoryDetail, PublicRecord, SearchPage, SearchRequest } from '../discovery.ts'
import type { ContentRecord } from './content.ts'

/** Only published, safe metadata may be returned from search and detail resolution. */
export interface PublicDiscoveryRepository {
  search(request: SearchRequest): Promise<SearchPage & { directoryDetails?: Record<string, DirectoryDetail> }>
  detail(request: DetailRequest): Promise<readonly PublicRecord[]>
}

export interface ReviewSelection {
  result: DetailResolution
  list: ContentRecord[]
  record: ContentRecord | null
}
