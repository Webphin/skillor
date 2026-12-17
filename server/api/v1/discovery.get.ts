import { discoveryFor } from '../../utils/discovery-for'
import { isSection } from '../../../shared/site/discovery'
import type { DiscoverySearchResponse } from '../../../types/discovery.ts'
export default defineEventHandler(async (event):Promise<DiscoverySearchResponse> => {
  setResponseHeader(event,'Cache-Control','no-store')
  const query = getQuery(event)
  const scope = query.scope === undefined ? '' : query.scope
  if (scope !== '' && !isSection(scope)) {
    throw createError({statusCode:400,statusMessage:'Invalid discovery scope'})
  }
  return discoveryFor(event).search(query, scope)
})
