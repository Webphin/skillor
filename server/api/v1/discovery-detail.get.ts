import { publicDiscovery } from '../../services/public-discovery'
import { sections, type SectionKey } from '../../../shared/site/navigation'
export default defineEventHandler(async event => {
  setResponseHeader(event,'Cache-Control','no-store')
  const q = getQuery(event)
  const value=(v:unknown)=>typeof v==='string'?v:''
  const section=value(q.section)
  if(!sections.some(s=>s.key===section)) throw createError({statusCode:404,statusMessage:'Page not found'})
  // Deliberately guest-only. Real session authorization belongs to the approved
  // account and protected-content implementation, not a client query parameter.
  return publicDiscovery.detail({section:section as SectionKey,publicId:value(q.publicId),slug:value(q.slug),...(q.coursePublicId!==undefined||q.courseSlug!==undefined?{coursePublicId:value(q.coursePublicId),courseSlug:value(q.courseSlug)}:{})})
})
