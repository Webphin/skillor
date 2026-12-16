// Public discovery service boundary. The approved D005/D012 implementation
// supplies the authoritative published-record repository. Until then this
// explicitly reports unavailable, never a misleading successful empty result.
import { normalizeSearch, resolveDetail, searchRecords, type DetailRequest, type PublicRecord, type SearchRequest } from '../../shared/site/discovery.ts'
import type {DirectoryDetail} from '../../shared/site/d005-content.ts'
import type { SectionKey } from '../../shared/site/navigation.ts'
export interface PublicDiscoveryRepository {
  // Return metadata only, scoped and publication-filtered at the source.
  // Never return protected bodies, user data, or media locations.
  search(request: SearchRequest): Promise<ReturnType<typeof searchRecords> & {directoryDetails?:Record<string,DirectoryDetail>}>
  detail(request: DetailRequest): Promise<readonly PublicRecord[]>
}
export function createDiscoveryService(repository: PublicDiscoveryRepository | null, allowDevelopment=false) {
  return {
    async search(input: Record<string, unknown>, scope: SectionKey | '' = '') {
      const request = normalizeSearch(input, scope)
      if (!repository) return { status: 'unavailable' as const, request }
      const results = await repository.search(request)
      // A persistence adapter must enforce published visibility and bounded results.
      // The public response is projected explicitly even if an adapter adds fields.
      return { status: 'ready' as const, request, total: results.total, page: request.page, pageSize: results.pageSize, categories:results.categories,
        directoryDetails:results.directoryDetails||{}, items: results.items.map(({type,title,summary,url})=>({type,title,summary,url})) }
    },
    async detail(request: DetailRequest, authenticated = false) {
      if (!repository) return { status: 'not-found' as const }
      return resolveDetail(await repository.detail(request), request, authenticated, allowDevelopment)
    }
  }
}
export const publicDiscovery = createDiscoveryService(null)
