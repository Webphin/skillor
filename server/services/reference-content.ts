// The credential-free CI fixture uses exactly the same D005 reference package.
import {searchRecords,type DetailRequest} from '../../shared/site/discovery.ts'
import {metadata,detailFrom,type DomainRecord} from '../../shared/site/d005-domain.ts'
import {loadAssets} from '../../shared/site/d005-media.ts'
import {resolve} from 'node:path'
import manifest from '../../content/development/d005-media.json' with {type:'json'}
import records from '../../content/development/d005-reference.json' with {type:'json'}
export type ReferenceRecord=DomainRecord
export const referenceRecords=records as unknown as readonly DomainRecord[]
async function assets(){return loadAssets(resolve(process.cwd(),'content/development'),manifest,referenceRecords)}
export const referenceRepository={
 async search(request:Parameters<typeof searchRecords>[1]){return searchRecords(metadata(referenceRecords),request,true)},
 async detail(){return metadata(referenceRecords)},
 async content(){return metadata(referenceRecords)},
 async selected(request:DetailRequest,authenticated:boolean){const records=metadata(referenceRecords),result=detailFrom(records,request,authenticated);const meta=result.status==='found'?records.find(r=>r.publicId.toLowerCase()===request.publicId.toLowerCase()):undefined;const record=meta?referenceRecords.find(r=>r.publicId===meta.publicId):undefined;const media=record?.attachments?.length?(await assets()).filter(a=>record.attachments?.some(x=>x.key===a.key)).map(a=>({key:a.key,title:record.attachments!.find(x=>x.key===a.key)!.title,filename:a.filename,mime:a.mime,size:a.size})):[];return {records,result,record:record?{...record,media}:undefined}},
 async download(id:string,assetKey?:string,inline=false,authenticated=true){const r=metadata(referenceRecords).find(r=>r.publicId===id);if(!r||inline&&r.access==='authenticated'&&!authenticated)return;const record=referenceRecords.find(x=>x.publicId===id);const ref=assetKey?record?.attachments?.find(a=>a.key===assetKey):record?.attachments?.[0];return ref?(await assets()).find(a=>a.key===ref.key&&(!inline||a.mime.startsWith('image/'))):undefined}
}
