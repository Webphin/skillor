import {hasReferenceContent,hasAccount} from '../../utils/account-session'
import {referenceFor} from '../../utils/discovery-for'
import {pgReferenceRepository} from '../../services/pg-reference'
import {webinarStatus,validWebinarLink} from '../../../shared/site/d005-webinar'
import {isPublicId,isSlug} from '../../../shared/site/navigation'
export default defineEventHandler(async event=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 if(!hasReferenceContent(event))throw createError({statusCode:404,statusMessage:'Not found'})
 const {id,slug,kind}=getQuery(event)
 if(!isPublicId(id)||!isSlug(slug)||(kind!=='meeting'&&kind!=='recording'))throw createError({statusCode:404,statusMessage:'Not found'})
 const account=hasAccount(event)
 const {result,record}=await referenceFor(event)!.selected({section:'webinars',publicId:id,slug},account)
 if(result.status!=='found'||!record?.event||record.event.reference)throw createError({statusCode:404,statusMessage:'Not found'})
 if(kind==='meeting'){const subject=event.context.skillorSubject;if(!account||typeof subject!=='string')throw createError({statusCode:401,statusMessage:'Sign in required'});if(!webinarStatus(record.event).join||!record.meetingUrl||!validWebinarLink(record.meetingUrl,'meeting')||!useRuntimeConfig(event).reviewAuth||!await pgReferenceRepository.registered(id,subject))throw createError({statusCode:403,statusMessage:'Participation unavailable'});return sendRedirect(event,record.meetingUrl,302)}
 if(record.event.state!=='completed'||!record.recordingUrl||!validWebinarLink(record.recordingUrl,'recording'))throw createError({statusCode:404,statusMessage:'Recording unavailable'})
 if(record.recordingAccess!=='open'&&!account)throw createError({statusCode:401,statusMessage:'Sign in required'})
 return sendRedirect(event,record.recordingUrl,302)
})
