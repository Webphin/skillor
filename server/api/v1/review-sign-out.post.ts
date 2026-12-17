import {endReviewSession} from '../../utils/review-session'
import type { ReviewSessionResponse } from '../../../types/account.ts'
export default defineEventHandler((event):ReviewSessionResponse=>{endReviewSession(event);return {signedIn:false}})
