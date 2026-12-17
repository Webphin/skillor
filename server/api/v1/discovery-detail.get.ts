import { discoveryFor,referenceFor } from '../../utils/discovery-for'
import { hasReferenceContent,hasAccount } from '../../utils/account-session'
import { d005Postgres } from '../../services/d005-postgres'
import { detailPayload } from '../../../shared/site/d005-content'
import { sections } from '../../../shared/site/navigation'
import type { SectionKey } from '../../../types/navigation.ts'
import type { DetailRequest, DiscoveryDetailResponse } from '../../../types/discovery.ts'
export default defineEventHandler(async (event):Promise<DiscoveryDetailResponse> => {
 setResponseHeader(event,'Cache-Control','private, no-store')
 const q=getQuery(event),value=(v:unknown)=>typeof v==='string'?v:'',section=value(q.section)
 if(!sections.some(s=>s.key===section))throw createError({statusCode:404,statusMessage:'Page not found'})
 const request:DetailRequest={section:section as SectionKey,publicId:value(q.publicId),slug:value(q.slug),...(q.coursePublicId!==undefined||q.courseSlug!==undefined?{coursePublicId:value(q.coursePublicId),courseSlug:value(q.courseSlug)}:{})}
 const authenticated=hasAccount(event)
 if(!hasReferenceContent(event))return discoveryFor(event).detail(request,authenticated)
 const repository=referenceFor(event)
 if(!repository)throw createError({statusCode:503,statusMessage:'Content temporarily unavailable'})
 const {result,list,record}=await repository.select(request,authenticated)
 if(result.status!=='found')return result
 if(!record)throw createError({statusCode:404,statusMessage:'Page not found'})
 const subject=event.context.skillorSubject
 const registrationAvailable=record.type==='webinar'&&record.eventStatus==='upcoming'&&!record.cancelled&&useRuntimeConfig(event).reviewAuth
 const registered=registrationAvailable&&authenticated&&typeof subject==='string'?await d005Postgres.registered(record.publicId,subject):false
 return {...result,...detailPayload(list,record,authenticated),registrationAvailable,registered}
})
