// D005 formative practice policy. This is an internal domain contract,
// not the D012 physical schema or D013 public API. No attempt storage.
type Choice = { id:string; label:string }
type Base = { id:string; prompt:string; explanation:string }
export type PracticeQuestion =
 | (Base & { kind:'single'; choices:readonly Choice[]; correct:string })
 | (Base & { kind:'multiple'; choices:readonly Choice[]; correct:readonly string[] })
 | (Base & { kind:'numeric'; correct:number })
export type PracticeGroup = { id:string; stimulus?:string; questions:readonly PracticeQuestion[] }
// This context is supplied by a trusted server after resolving and authorizing
// the published lesson. Never construct it from request-body flags.
export type PracticeAccess = { authenticated:boolean; lessonAuthorized:boolean }
const allowed=(access:PracticeAccess)=>access.authenticated===true&&access.lessonAuthorized===true
const nonempty=(s:string)=>typeof s==='string'&&s.trim().length>0
export function validatePractice(groups:readonly PracticeGroup[]) {
 const groupIds=new Set<string>(), questionIds=new Set<string>()
 for(const g of groups){
  if(!nonempty(g.id)||groupIds.has(g.id)||!g.questions.length)throw Error('Invalid practice group')
  groupIds.add(g.id)
  for(const q of g.questions){
   if(!nonempty(q.id)||questionIds.has(q.id)||!nonempty(q.prompt)||!nonempty(q.explanation))throw Error('Invalid practice question')
   questionIds.add(q.id)
   if(q.kind==='numeric'){
    if(!Number.isFinite(q.correct))throw Error('Invalid numerical answer')
    continue
   }
   if(q.kind!=='single'&&q.kind!=='multiple')throw Error('Unsupported practice type')
   const ids=new Set(q.choices.map(c=>c.id))
   if(q.choices.length<2||ids.size!==q.choices.length||q.choices.some(c=>!nonempty(c.id)||!nonempty(c.label)))throw Error('Invalid choices')
   const answers=q.kind==='single'?[q.correct]:q.correct
   if(!answers.length||new Set(answers).size!==answers.length||answers.some(a=>!ids.has(a)))throw Error('Invalid correct choice')
  }
 }
}
export function practiceView(groups:readonly PracticeGroup[],access:PracticeAccess) {
 if(!allowed(access))return {status:'restricted' as const}
 validatePractice(groups)
 return {status:'ready' as const,groups:groups.map(g=>({id:g.id,stimulus:g.stimulus,questions:g.questions.map(q=>({
  id:q.id,prompt:q.prompt,kind:q.kind,...(q.kind==='numeric'?{}:{choices:q.choices.map(({id,label})=>({id,label}))})
 }))}))}
}
export function checkPractice(groups:readonly PracticeGroup[],questionId:string,response:unknown,access:PracticeAccess) {
 if(!allowed(access))return {status:'restricted' as const}
 validatePractice(groups)
 const q=groups.flatMap(g=>g.questions).find(q=>q.id===questionId)
 if(!q)return {status:'not-found' as const}
 let correct:boolean
 if(q.kind==='numeric'){
  // Exact finite numeric answers for this increment; tolerance policy is deferred.
  if(typeof response!=='number'||!Number.isFinite(response))return {status:'invalid-answer' as const}
  correct=response===q.correct
 }else if(q.kind==='single'){
  if(typeof response!=='string'||!q.choices.some(c=>c.id===response))return {status:'invalid-answer' as const}
  correct=response===q.correct
 }else{
  if(!Array.isArray(response)||!response.length||new Set(response).size!==response.length||response.some(v=>typeof v!=='string'||!q.choices.some(c=>c.id===v)))return {status:'invalid-answer' as const}
  correct=response.length===q.correct.length&&q.correct.every(id=>response.includes(id))
 }
 return {status:'checked' as const,correct,answer:Array.isArray(q.correct)?[...q.correct]:q.correct,explanation:q.explanation}
}
