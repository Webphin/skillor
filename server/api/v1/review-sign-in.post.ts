import {startReviewSession} from '../../utils/review-session'
export default defineEventHandler(event=>{startReviewSession(event);return {signedIn:true}})
