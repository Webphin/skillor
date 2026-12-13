import {endReviewSession} from '../../utils/review-session'
export default defineEventHandler(event=>{endReviewSession(event);return {signedIn:false}})
