import {hasReferenceContent,hasAccount} from '../../utils/account-session'
import {referenceFor} from '../../utils/discovery-for'
import {isPublicId} from '../../../shared/site/navigation'
export default defineEventHandler(async event=>{
 if(!hasReferenceContent(event))throw createError({statusCode:404,statusMessage:'Not found'})
 setResponseHeader(event,'Cache-Control','private, no-store')
 const {id,asset}=getQuery(event)
 if(!isPublicId(id)||typeof asset!=='string'||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(asset))throw createError({statusCode:404,statusMessage:'Media not found'})
 const file=await referenceFor(event)!.download(id,asset,true,hasAccount(event))
 if(!file||!file.mime.startsWith('image/'))throw createError({statusCode:404,statusMessage:'Media not found'})
 setResponseHeader(event,'Content-Type',file.mime)
 setResponseHeader(event,'X-Content-Type-Options','nosniff')
 return file.bytes
})
