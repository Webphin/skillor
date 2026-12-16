import {hasAccount,hasReferenceContent} from '../../utils/account-session'
import {referenceFor} from '../../utils/discovery-for'
import {isPublicId} from '../../../shared/site/navigation'
import {checkPractice} from '../../../shared/site/d005-content'
import {validReviewAction} from '../../../shared/site/d005-origin'
export default defineEventHandler(async event=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 if(!hasReferenceContent(event))throw createError({statusCode:404,statusMessage:'Not found'})
 if(!hasAccount(event))throw createError({statusCode:401,statusMessage:'Sign in required'})
 const cfg=useRuntimeConfig(event)
 if(!validReviewAction(getHeader(event,'origin'),getHeader(event,'x-forwarded-host')||getHeader(event,'host'),getHeader(event,'x-skillor-review-action'),cfg.auth0.appBaseUrl,cfg.reviewPublicOnly))throw createError({statusCode:403,statusMessage:'Invalid request origin'})
 const input=await readBody(event)
 if(!isPublicId(input?.publicId)||typeof input?.questionId!=='string'||input.questionId.length>80)throw createError({statusCode:400,statusMessage:'Invalid question'})
 const questions=await referenceFor(event)!.questions(input.publicId.toLowerCase())
 const result=checkPractice(questions,input.questionId,input.response)
 if(!result)throw createError({statusCode:400,statusMessage:'Invalid response or question unavailable'})
 return result
})
