// D005 webinar lifecycle contract; real provider operational policies remain D010/D015.
export type WebinarEvent={state:'scheduled'|'rescheduled'|'live'|'completed'|'cancelled';startAt:string;endAt:string;timeZone:string;reference:boolean}
export function validateWebinarEvent(v:unknown):asserts v is WebinarEvent{
 const e=v as WebinarEvent
 const timestamp=(s:unknown)=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s)&&Number.isFinite(Date.parse(s))
 if(!e||typeof e!=='object'||Object.keys(e).some(k=>!['state','startAt','endAt','timeZone','reference'].includes(k))||!['scheduled','rescheduled','live','completed','cancelled'].includes(e.state)||!timestamp(e.startAt)||!timestamp(e.endAt)||Date.parse(e.startAt)>=Date.parse(e.endAt)||typeof e.reference!=='boolean'||typeof e.timeZone!=='string'||e.timeZone.length>64)throw Error('Invalid webinar event')
 try{new Intl.DateTimeFormat('en',{timeZone:e.timeZone}).format()}catch{throw Error('Invalid webinar time zone')}
}
export function webinarStatus(e:WebinarEvent,now=Date.now()){
 const start=Date.parse(e.startAt),end=Date.parse(e.endAt)
 if(e.state==='cancelled')return {group:'previous' as const,label:'Cancelled',register:false,join:false}
 if(e.state==='completed')return {group:'previous' as const,label:'Completed',register:false,join:false}
 if(e.reference)return {group:'upcoming' as const,label:'Illustrative scheduled session',register:true,join:false}
 if(now>=end)return {group:'previous' as const,label:'Scheduled time ended',register:false,join:false}
 if(e.state==='live'&&now>=start)return {group:'upcoming' as const,label:'Live',register:true,join:true}
 if(now>=start)return {group:'upcoming' as const,label:'Scheduled session window',register:true,join:true}
 return {group:'upcoming' as const,label:e.state==='rescheduled'?'Rescheduled':'Upcoming',register:true,join:false}
}
export function validWebinarLink(raw:unknown,kind:'meeting'|'recording'){
 if(typeof raw!=='string'||raw.length>2048||/[\u0000-\u0020\u007f\\]/.test(raw))return false
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port)return false
 const zoom=u.hostname==='zoom.us'||u.hostname.endsWith('.zoom.us')
 return kind==='meeting'?zoom&&/^\/(j|my)\//.test(u.pathname):zoom&&u.pathname.startsWith('/rec/')
 }catch{return false}
}
