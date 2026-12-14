// The credential-free CI fixture uses exactly the same D005 reference package.
import {searchRecords,type DetailRequest} from '../../shared/site/discovery.ts'
import {metadata,detailFrom,type DomainRecord} from '../../shared/site/d005-domain.ts'
import records from '../../content/development/d005-reference.json' with {type:'json'}
export type ReferenceRecord=DomainRecord
export const referenceRecords=records as unknown as readonly DomainRecord[]
export const referenceRepository={
 async search(request:Parameters<typeof searchRecords>[1]){return searchRecords(metadata(referenceRecords),request,true)},
 async detail(){return metadata(referenceRecords)},
 async content(){return metadata(referenceRecords)},
 async selected(request:DetailRequest,authenticated:boolean){const records=metadata(referenceRecords),result=detailFrom(records,request,authenticated);const meta=result.status==='found'?records.find(r=>r.publicId.toLowerCase()===request.publicId.toLowerCase()):undefined;const record=meta?referenceRecords.find(r=>r.publicId===meta.publicId):undefined;return {records,result,record}},
 async download(id:string){const r=metadata(referenceRecords).find(r=>r.publicId===id&&(r.type==='resource'||r.type==='webinar'));return r?referenceRecords.find(x=>x.publicId===id):undefined}
}
