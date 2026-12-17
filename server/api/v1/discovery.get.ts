import { discoveryFor } from '../../utils/discovery-for'
import { sections } from '../../../shared/site/navigation'
import type { SectionKey } from '../../../types/navigation.ts'
import type { DiscoverySearchResponse } from '../../../types/discovery.ts'
export default defineEventHandler(async (event):Promise<DiscoverySearchResponse> => {
  setResponseHeader(event,'Cache-Control','no-store')
  const query = getQuery(event)
  const scope = query.scope
  if (scope !== undefined && scope !== '' && (typeof scope !== 'string' || !sections.some(s=>s.key===scope))) {
    throw createError({statusCode:400,statusMessage:'Invalid discovery scope'})
  }
  return discoveryFor(event).search(query, (scope || '') as SectionKey | '')
})
