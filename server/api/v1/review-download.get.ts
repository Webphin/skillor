import {hasReferenceContent,hasAccount} from '../../utils/account-session'
import {referenceFor} from '../../utils/discovery-for'
import {isPublicId} from '../../../shared/site/navigation'
export default defineEventHandler(async event=>{
 if(!hasReferenceContent(event))throw createError({statusCode:404,statusMessage:'Not found'})
 setResponseHeader(event,'Cache-Control','private, no-store')
 if(!hasAccount(event))throw createError({statusCode:401,statusMessage:'Sign in required'})
 const {id,asset}=getQuery(event)
 if(!isPublicId(id)||(asset!==undefined&&(typeof asset!=='string'||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(asset))))throw createError({statusCode:404,statusMessage:'Resource not found'})
 const file=await referenceFor(event)!.download(id,typeof asset==='string'?asset:undefined)
 if(!file)throw createError({statusCode:404,statusMessage:'Resource not found'})
 setResponseHeader(event,'Content-Type',file.mime)
 setResponseHeader(event,'Content-Disposition','attachment; filename="'+file.filename+'"')
 setResponseHeader(event,'X-Content-Type-Options','nosniff')
 return file.bytes
})
