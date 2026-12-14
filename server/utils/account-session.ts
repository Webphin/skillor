import type { H3Event } from 'h3'
import { reviewSignedIn } from './review-session'
export function hasAccount(event: H3Event): boolean {
  const config = useRuntimeConfig(event)
  return config.reviewPublicOnly ? reviewSignedIn(event) : event.context.skillorAccount === true
}
export function hasReferenceContent(event: H3Event): boolean {
  const config = useRuntimeConfig(event)
  return config.reviewPublicOnly === true || config.reviewAuth === true
}
