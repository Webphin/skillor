import {hasAccount} from '../../utils/account-session'
import {isPublicId} from '../../../shared/site/navigation'
import {pgReferenceRepository} from '../../services/pg-reference'
import type { WebinarRegistrationRequest, WebinarRegistrationResponse } from '../../../types/account.ts'
export default defineEventHandler(async (event):Promise<WebinarRegistrationResponse>=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 const cfg=useRuntimeConfig(event)
 if(!cfg.reviewAuth)throw createError({statusCode:404,statusMessage:'Not found'})
 if(getHeader(event,'origin')!==cfg.auth0.appBaseUrl||getHeader(event,'x-skillor-review-action')!=='1')throw createError({statusCode:403,statusMessage:'Invalid request origin'})
 const subject=event.context.skillorSubject
 if(!hasAccount(event)||typeof subject!=='string'||!subject)throw createError({statusCode:401,statusMessage:'Sign in required'})
 const body=await readBody<Partial<Record<keyof WebinarRegistrationRequest, unknown>> | null>(event)
 if(!isPublicId(body?.publicId))throw createError({statusCode:400,statusMessage:'Invalid webinar identity'})
 await pgReferenceRepository.register(body.publicId,subject)
 if(!await pgReferenceRepository.registered(body.publicId,subject))throw createError({statusCode:404,statusMessage:'Webinar not found'})
 return {registered:true}
})
