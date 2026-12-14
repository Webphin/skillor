// D005 development-only independent tables; production ERD remains D012.
import {prisma} from '../utils/db'
import type {Prisma} from '@prisma/client'
import {reviewTargetConfirmed} from '../../shared/site/auth-review'
import {searchRecords,type SearchRequest,type DetailRequest} from '../../shared/site/discovery'
import {detailFrom} from '../../shared/site/d005-domain'
import {readMetadata,readBody,readAttachments} from './d005-store'
import {webinarStatus,type WebinarEvent} from '../../shared/site/d005-webinar'
import {readPrivateAsset,referenceAssetRoot} from '../../shared/site/d005-media'
type Db=Prisma.TransactionClient
function guard(){if(!reviewTargetConfirmed(process.env))throw createError({statusCode:503,statusMessage:'Development target not verified'})}
function snapshot<T>(fn:(tx:Db)=>Promise<T>){guard();return prisma.$transaction(fn,{isolationLevel:'RepeatableRead'})}
export const pgReferenceRepository={
 async search(request:SearchRequest){return snapshot(async tx=>searchRecords(await readMetadata(tx),request,true))},
 async detail(){return snapshot(readMetadata)},
 async content(){return snapshot(readMetadata)},
 async selected(request:DetailRequest,authenticated:boolean){return snapshot(async tx=>{
  const records=await readMetadata(tx),result=detailFrom(records,request,authenticated)
  const meta=result.status==='found'?records.find(r=>r.publicId.toLowerCase()===request.publicId.toLowerCase()):undefined
  return {records,result,record:meta?await readBody(tx,meta):undefined}
 })},
 async download(id:string,assetKey?:string,inline=false,authenticated=true){return snapshot(async tx=>{const meta=(await readMetadata(tx)).find(r=>r.publicId===id);if(!meta||inline&&meta.access==='authenticated'&&!authenticated)return;const assets=await readAttachments(tx,meta);const asset=assetKey?assets.find(a=>a.key===assetKey):assets[0];if(!asset||inline&&!asset.mime.startsWith('image/'))return;return {filename:asset.filename,mime:asset.mime,bytes:await readPrivateAsset(referenceAssetRoot(),asset)}})},
 async register(publicId:string,subject:string){return snapshot(async tx=>{const rows=await tx.$queryRaw<{id:string;event:WebinarEvent}[]>`SELECT id::text AS id,extras->'event' AS event FROM skillor_d005_review.webinar WHERE public_id=${publicId}::uuid AND publication='published' FOR SHARE`;const row=rows[0];if(!row?.event||!webinarStatus(row.event).register)return 0;await tx.$executeRaw`INSERT INTO skillor_d005_review.webinar_registration(webinar_id,auth_subject) VALUES(${row.id}::uuid,${subject}) ON CONFLICT DO NOTHING`;return 1})},
 async registered(publicId:string,subject:string){guard();const rows=await prisma.$queryRaw<{registered:boolean}[]>`SELECT EXISTS(SELECT 1 FROM skillor_d005_review.webinar_registration r JOIN skillor_d005_review.webinar c ON r.webinar_id=c.id WHERE c.public_id=${publicId}::uuid AND c.publication='published' AND r.auth_subject=${subject}) AS registered`;return rows[0]?.registered===true}
}
