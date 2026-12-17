// Credential-free CI fixture adapter. The authenticated review reads PostgreSQL.
import {searchRecords} from '../../shared/site/discovery.ts'
import records from '../../content/development/d004-reference.json' with {type:'json'}
import type { ReferenceRecord } from '../../types/server/content.ts'
import type { SearchRequest } from '../../types/discovery.ts'
export const referenceRecords=records as readonly ReferenceRecord[]
export const referenceRepository={
 async search(request:SearchRequest) {return searchRecords(referenceRecords,request,true)},
 async detail(){return referenceRecords},
 async content(){return referenceRecords}
}
