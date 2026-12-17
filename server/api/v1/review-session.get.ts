import {hasAccount} from '../../utils/account-session'
import type { ReviewSessionResponse } from '../../../types/account.ts'
export default defineEventHandler((event):ReviewSessionResponse=>{
  setResponseHeader(event,'Cache-Control','private, no-store')
  return {signedIn:hasAccount(event)}
})
