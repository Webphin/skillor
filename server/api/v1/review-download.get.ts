import {hasReferenceContent,hasAccount} from '../../utils/account-session'
import {referenceFor} from '../../utils/discovery-for'
import {isPublicId} from '../../../shared/site/navigation'
export default defineEventHandler(async event=>{
 if(!hasReferenceContent(event))throw createError({statusCode:404,statusMessage:'Not found'})
 setResponseHeader(event,'Cache-Control','private, no-store')
 if(!hasAccount(event))throw createError({statusCode:401,statusMessage:'Sign in required'})
 const id=getQuery(event).id
 if(!isPublicId(id))throw createError({statusCode:404,statusMessage:'Resource not found'})
 const asset=await referenceFor(event)!.downloadable(id.toLowerCase())
 if(!asset)throw createError({statusCode:404,statusMessage:'Resource not found'})
 setResponseHeader(event,'Content-Type',asset.mime+'; charset=utf-8')
 setResponseHeader(event,'Content-Disposition','attachment; filename="'+asset.filename+'"')
 setResponseHeader(event,'X-Content-Type-Options','nosniff')
 return asset.text
})
