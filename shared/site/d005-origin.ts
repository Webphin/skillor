// Browser action protection; never use an arbitrary forwarded host as an allowlist.
export function validReviewAction(origin:unknown,host:unknown,header:unknown,configuredOrigin:string,fixture=false){
 if(typeof origin!=='string'||typeof host!=='string'||header!=='1')return false
 try{const u=new URL(origin);if(u.origin!==origin||u.host!==host)return false
  return fixture?(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname))||origin===configuredOrigin:u.protocol==='https:'&&(origin===configuredOrigin||/^pr-[1-9][0-9]*-review\.skillor\.in$/.test(u.hostname)&&!u.port)
 }catch{return false}
}
