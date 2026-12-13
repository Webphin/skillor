import {requireReview,reviewSignedIn} from '../../utils/review-session'
export default defineEventHandler(event=>{requireReview(event);return {signedIn:reviewSignedIn(event)}})
