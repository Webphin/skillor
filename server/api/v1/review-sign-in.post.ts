import {startReviewSession} from '../../utils/review-session'
import type { ReviewSessionResponse } from '../../../types/account.ts'
export default defineEventHandler((event):ReviewSessionResponse=>{startReviewSession(event);return {signedIn:true}})
