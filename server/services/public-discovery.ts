import { normalizeSearch, resolveDetail } from '../../shared/site/discovery.ts'
import type { PublicDiscoveryRepository } from '../../types/server/discovery.ts'
import type { DetailRequest, DetailResolution, DiscoverySearchResponse, SearchScope } from '../../types/discovery.ts'

export function createDiscoveryService(repository: PublicDiscoveryRepository | null, allowDevelopment=false) {
  return {
    async search(input: Record<string, unknown>, scope: SearchScope = ''): Promise<DiscoverySearchResponse> {
      const request = normalizeSearch(input, scope)
      if (!repository) return { status: 'unavailable' as const, request }
      const results = await repository.search(request)
      // A persistence adapter must enforce published visibility and bounded results.
      // The public response is projected explicitly even if an adapter adds fields.
      return { status: 'ready' as const, request, total: results.total, page: request.page, pageSize: results.pageSize, categories:results.categories,
        items: results.items.map(({type,title,summary,url})=>({type,title,summary,url})) }
    },
    async detail(request: DetailRequest, authenticated = false): Promise<DetailResolution> {
      if (!repository) return { status: 'not-found' as const }
      return resolveDetail(await repository.detail(request), request, authenticated, allowDevelopment)
    }
  }
}
export const publicDiscovery = createDiscoveryService(null)
