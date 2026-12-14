// Shared development reference media. No production provider assumed.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join,basename} from 'node:path'
import {homedir} from 'node:os'
import {createHash} from 'node:crypto'
import type {DomainRecord} from './d005-domain.ts'
export type Asset={key:string;filename:string;mime:string;size:number;digest:string;bytes:Buffer}
export const referenceAssetRoot=()=>join(homedir(),'.local','share','skillor','d005-reference-assets')
const validKey=(s:unknown)=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(s)
const safeName=(s:unknown):s is string=>typeof s==='string'&&s.length<=160&&/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(s)&&basename(s)===s
const mimeByExt:Record<string,string>={csv:'text/csv',pdf:'application/pdf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex')
function checkBytes(b:Buffer,ext:string){if(!b.length||b.length>10*1024*1024)throw Error('Reference media size invalid');if(ext==='csv'){if(b.includes(0))throw Error('Invalid CSV');new TextDecoder('utf-8',{fatal:true}).decode(b);return}
 const ok=ext==='pdf'?b.subarray(0,5).toString()==='%PDF-':ext==='xlsx'||ext==='pptx'?b.subarray(0,4).equals(Buffer.from([80,75,3,4])):ext==='png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):ext==='jpg'||ext==='jpeg'?b[0]===255&&b[1]===216:ext==='webp'?b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP':false
 if(!ok)throw Error('Reference media signature mismatch')
}
export async function loadAssets(directory:string,manifest:unknown,records:readonly DomainRecord[]):Promise<Asset[]>{
 if(!Array.isArray(manifest)||manifest.length>1000)throw Error('Invalid media manifest')
 const keys=new Set<string>(),hashes=new Set<string>(),result:Asset[]=[]
 for(const m of manifest){if(!m||!validKey(m.key)||keys.has(m.key)||!safeName(m.file)||!safeName(m.filename))throw Error('Invalid media identity')
 const ext=m.file.split('.').at(-1)!.toLowerCase();if(mimeByExt[ext]!==m.mime||m.filename.split('.').at(-1)?.toLowerCase()!==ext)throw Error('Unsupported media type')
 const bytes=await readFile(resolve(directory,'files',m.file));checkBytes(bytes,ext);const digest=sha(bytes);if(hashes.has(digest))throw Error('Reuse one media key for identical assets');keys.add(m.key);hashes.add(digest);result.push({key:m.key,filename:m.filename,mime:m.mime,size:bytes.length,digest,bytes})
 }
 for(const r of records)for(const a of r.attachments||[])if(!keys.has(a.key))throw Error('Attachment not in media manifest')
 return result
}
export async function stageAssets(root:string,assets:readonly Asset[]){await mkdir(root,{recursive:true,mode:0o700});for(const a of assets){const path=join(root,a.digest);try{await writeFile(path,a.bytes,{flag:'wx',mode:0o600})}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e}if(sha(await readFile(path))!==a.digest)throw Error('Existing asset integrity mismatch')}}
export async function readPrivateAsset(root:string,asset:{digest:string;size:number}){if(!/^[a-f0-9]{64}$/.test(asset.digest)||!Number.isInteger(asset.size)||asset.size<=0||asset.size>10*1024*1024)throw Error('Invalid stored asset');const bytes=await readFile(join(root,asset.digest));if(bytes.length!==asset.size||sha(bytes)!==asset.digest)throw Error('Stored media integrity mismatch');return bytes}
