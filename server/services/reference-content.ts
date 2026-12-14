// Credential-free CI fixture adapter. The authenticated review reads PostgreSQL.
import {searchRecords, type PublicRecord} from '../../shared/site/discovery.ts'
import records from '../../content/development/d004-reference.json' with {type:'json'}
export type ReferenceSection={title:string;paragraphs:readonly string[];table?:{headers:readonly string[];rows:readonly (readonly string[])[]}}
export type ReferenceRecord=PublicRecord & {body:readonly string[];markdown?:string;download?:string;sections?:readonly ReferenceSection[];modules?:readonly {title:string;lessons:readonly string[]}[];eventStatus?:'reference'}
export const referenceRecords=records as readonly ReferenceRecord[]
export const referenceRepository={
 async search(request:Parameters<typeof searchRecords>[1]) {return searchRecords(referenceRecords,request,true)},
 async detail(){return referenceRecords},
 async content(){return referenceRecords}
}
