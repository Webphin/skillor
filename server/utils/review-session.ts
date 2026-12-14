// Review-only session, isolated from Auth0, databases and real user identity.
import {randomBytes} from 'node:crypto'
import type {H3Event} from 'h3'
const COOKIE='skillor_review_session'
const TTL=60*60*4
const sessions=new Map<string,number>()
export function isReview(event:H3Event) {return useRuntimeConfig(event).reviewPublicOnly===true}
export function requireReview(event:H3Event) {if(!isReview(event))throw createError({statusCode:404,statusMessage:'Not found'});setResponseHeader(event,'Cache-Control','no-store')}
export function reviewSignedIn(event:H3Event) {
  if(!isReview(event))return false
  const token=getCookie(event,COOKIE)
  if(!token)return false
  const expiry=sessions.get(token)
  if(!expiry||expiry<=Date.now()){sessions.delete(token);return false}
  return true
}
export function requireReviewAction(event:H3Event) {
  requireReview(event)
  const site=getHeader(event,'sec-fetch-site')
  if(getHeader(event,'x-skillor-review-action')!=='1'||(site&&site!=='same-origin'))throw createError({statusCode:403,statusMessage:'Forbidden'})
}
function cookieOptions(event:H3Event){return {httpOnly:true,sameSite:'strict' as const,path:'/',secure:getRequestURL(event,{xForwardedProto:true}).protocol==='https:'}}
export function startReviewSession(event:H3Event) {
  requireReviewAction(event)
  const now=Date.now()
  for(const [token,expiry] of sessions)if(expiry<=now)sessions.delete(token)
  const previous=getCookie(event,COOKIE);if(previous)sessions.delete(previous)
  if(sessions.size>=1000)throw createError({statusCode:429,statusMessage:'Review session limit reached'})
  const token=randomBytes(32).toString('hex')
  sessions.set(token,now+TTL*1000)
  setCookie(event,COOKIE,token,{...cookieOptions(event),maxAge:TTL})
}
export function endReviewSession(event:H3Event){
  requireReviewAction(event)
  const token=getCookie(event,COOKIE);if(token)sessions.delete(token)
  deleteCookie(event,COOKIE,cookieOptions(event))
}
