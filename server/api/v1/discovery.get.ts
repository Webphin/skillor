import { publicDiscovery } from '../../services/public-discovery'
import { sections, type SectionKey } from '../../../shared/site/navigation'
export default defineEventHandler(async event => {
  setResponseHeader(event,'Cache-Control','no-store')
  const query = getQuery(event)
  const scope = query.scope
  if (scope !== undefined && scope !== '' && (typeof scope !== 'string' || !sections.some(s=>s.key===scope))) {
    throw createError({statusCode:400,statusMessage:'Invalid discovery scope'})
  }
  return publicDiscovery.search(query, (scope || '') as SectionKey | '')
})
