import {hasAccount} from '../../utils/account-session'
export default defineEventHandler(event=>{
  setResponseHeader(event,'Cache-Control','private, no-store')
  return {signedIn:hasAccount(event)}
})
