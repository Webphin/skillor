// Synthetic account and reference content only for the existing credential-free CI mode.
import raw from '../../content/development/d005-content.json' with {type:'json'}
import {flatten,metadata,scopedSearch,featuredRecords} from '../../shared/site/d005-content'
import {resolveDetail} from '../../shared/site/discovery'
import type { ContentPackage } from '../../types/server/content.ts'
import type { DetailRequest, SearchRequest } from '../../types/discovery.ts'
import type { ReviewSelection } from '../../types/server/discovery.ts'
const pkg=raw as ContentPackage
const rows=()=>flatten(pkg)
export const d005Fixture={
 async search(request:SearchRequest){return scopedSearch(metadata(rows()),request)},
 async featured(){return featuredRecords(metadata(rows()))},
 async detail(){return metadata(rows())},
 async select(request:DetailRequest,authenticated:boolean):Promise<ReviewSelection>{
  const all=rows(),list=metadata(all),result=resolveDetail(list,request,authenticated,true)
  return {result,list,record:result.status==='found'?all.find(r=>r.publicId===request.publicId.toLowerCase())||null:null}
 },
 async downloadable(id:string){const r=rows().find(r=>r.publicId===id&&r.publication==='published'&&r.assetId);return r?pkg.assets.find(a=>a.id===r.assetId)||null:null},
 async questions(id:string){return rows().find(r=>r.publicId===id&&r.publication==='published')?.practice||[]}
}
