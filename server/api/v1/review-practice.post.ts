import {hasAccount,hasReferenceContent} from '../../utils/account-session'
import {referenceFor} from '../../utils/discovery-for'
import {checkPractice} from '../../../shared/site/d005-domain'
import {isPublicId,isSlug} from '../../../shared/site/navigation'
export default defineEventHandler(async event=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 if(!hasReferenceContent(event))throw createError({statusCode:404,statusMessage:'Not found'})
 if(!hasAccount(event))throw createError({statusCode:401,statusMessage:'Sign in required'})
 const cfg=useRuntimeConfig(event)
 const expected=cfg.reviewAuth?cfg.auth0.appBaseUrl:getRequestURL(event).origin
 if(getHeader(event,'origin')!==expected||getHeader(event,'x-skillor-review-action')!=='1')throw createError({statusCode:403,statusMessage:'Invalid request origin'})
 const body=await readBody(event)
 if(!isPublicId(body?.publicId)||!isPublicId(body?.coursePublicId)||!isSlug(body?.slug)||!isSlug(body?.courseSlug)||typeof body?.questionId!=='string'||body.questionId.length>64)throw createError({statusCode:400,statusMessage:'Invalid practice request'})
 const {record,result}=await referenceFor(event)!.selected({section:'learn',publicId:body.publicId,slug:body.slug,coursePublicId:body.coursePublicId,courseSlug:body.courseSlug},true)
 if(result.status!=='found'||record?.type!=='lesson'||!record.practice)throw createError({statusCode:404,statusMessage:'Practice not found'})
 let feedback;try{feedback=checkPractice(record.practice,body.questionId,body.response)}catch{throw createError({statusCode:400,statusMessage:'Invalid practice response'})}
 if(!feedback)throw createError({statusCode:404,statusMessage:'Question not found'})
 return feedback
})
