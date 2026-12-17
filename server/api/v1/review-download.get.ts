import {hasReferenceContent,hasAccount} from '../../utils/account-session'
import {referenceFor} from '../../utils/discovery-for'
import {isPublicId} from '../../../shared/site/navigation'
export default defineEventHandler(async event=>{
 if(!hasReferenceContent(event))throw createError({statusCode:404,statusMessage:'Not found'})
 setResponseHeader(event,'Cache-Control','private, no-store')
 if(!hasAccount(event))throw createError({statusCode:401,statusMessage:'Sign in required'})
 const id=getQuery(event).id
 if(!isPublicId(id))throw createError({statusCode:404,statusMessage:'Resource not found'})
 const repository=referenceFor(event)
 if(!repository)throw createError({statusCode:404,statusMessage:'Not found'})
 const asset=await repository.downloadable(id.toLowerCase())
 if(!asset)throw createError({statusCode:404,statusMessage:'Resource not found'})
 setResponseHeader(event,'Content-Type',asset.mime+'; charset=utf-8')
 const safeFilename=asset.filename.replace(/[\r\n"\\;\x00-\x1f\x7f]/g,'_').replace(/^\.+$/,'download.txt').slice(0,180) || 'download.txt'
 setResponseHeader(event,'Content-Disposition','attachment; filename="'+safeFilename+'"')
 setResponseHeader(event,'X-Content-Type-Options','nosniff')
 return asset.text
})
