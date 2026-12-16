import {hasAccount} from '../../utils/account-session'
import {isPublicId} from '../../../shared/site/navigation'
import {d005Postgres} from '../../services/d005-postgres'
import {validReviewAction} from '../../../shared/site/d005-origin'
import type { WebinarRegistrationRequest, WebinarRegistrationResponse } from '../../../types/account.ts'
export default defineEventHandler(async (event):Promise<WebinarRegistrationResponse>=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 const cfg=useRuntimeConfig(event)
 if(!cfg.reviewAuth)throw createError({statusCode:404,statusMessage:'Not found'})
 if(!validReviewAction(getHeader(event,'origin'),getHeader(event,'x-forwarded-host')||getHeader(event,'host'),getHeader(event,'x-skillor-review-action'),cfg.auth0.appBaseUrl))throw createError({statusCode:403,statusMessage:'Invalid request origin'})
 const subject=event.context.skillorSubject
 if(!hasAccount(event)||typeof subject!=='string'||!subject)throw createError({statusCode:401,statusMessage:'Sign in required'})
 const body=await readBody<Partial<Record<keyof WebinarRegistrationRequest,unknown>> | null>(event)
 if(!isPublicId(body?.publicId))throw createError({statusCode:400,statusMessage:'Invalid webinar identity'})
 await d005Postgres.register(body.publicId,subject)
 if(!await d005Postgres.registered(body.publicId,subject))throw createError({statusCode:404,statusMessage:'Webinar not available'})
 return {registered:true}
})
