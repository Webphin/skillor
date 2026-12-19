// Public discovery service boundary. The approved D005/D012 implementation
// supplies the authoritative published-record repository. Until then this
// explicitly reports unavailable, never a misleading successful empty result.
import { sections } from '../../shared/site/navigation.ts'
import { normalizeSearch, resolveDetail } from '../../shared/site/discovery.ts'
import type { DetailRequest, DetailResolution, DiscoverySearchResponse, FeaturedDiscoveryResponse, PublicResult } from '../../types/discovery.ts'
import type { SectionKey } from '../../types/navigation.ts'
import type { PublicDiscoveryRepository } from '../../types/server/discovery.ts'
function projectResult({ type, title, summary, url }: PublicResult): PublicResult {
  return { type, title, summary, url }
}

export function createDiscoveryService(repository: PublicDiscoveryRepository | null, allowDevelopment=false) {
  return {
    async search(input: Record<string, unknown>, scope: SectionKey | '' = ''): Promise<DiscoverySearchResponse> {
      const request = normalizeSearch(input, scope)
      if (!repository) return { status: 'unavailable' as const, request }
      const results = await repository.search(request)
      // A persistence adapter must enforce published visibility and bounded results.
      // The public response is projected explicitly even if an adapter adds fields.
      return { status: 'ready' as const, request: { ...request, page: results.page }, total: results.total, page: results.page, pageSize: results.pageSize, categories:results.categories,categoryCounts:results.categoryCounts??{},
        directoryDetails:results.directoryDetails||{}, items: results.items.map(projectResult) }
    },
    async featured(): Promise<FeaturedDiscoveryResponse> {
      if (!repository) return { status: 'unavailable' }
      const items = await repository.featured()
      return {
        status: 'ready',
        items: sections.flatMap(section => {
          const item = items.find(candidate => candidate.type === section.type)
          return item ? [projectResult(item)] : []
        }),
      }
    },
    async detail(request: DetailRequest, authenticated = false): Promise<DetailResolution> {
      if (!repository) return { status: 'not-found' as const }
      return resolveDetail(await repository.detail(request), request, authenticated, allowDevelopment)
    }
  }
}
export const publicDiscovery = createDiscoveryService(null)
