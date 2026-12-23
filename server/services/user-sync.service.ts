import { prisma } from '../utils/db'
import { reviewTargetConfirmed } from '../../shared/site/auth-review'
import { syncLegacyAccount, syncReviewAccount } from './development-account'

import type { Auth0User } from '../../types/server/auth.ts'

export async function syncUser(user: Auth0User, developmentReview = false) {
  if (!user.sub) throw new Error('Auth0 subject is missing')
  if (developmentReview) {
    if (!reviewTargetConfirmed(process.env)) throw new Error('Development account target not verified')
    return syncReviewAccount(prisma, user)
  }
  return syncLegacyAccount(prisma, user)
}
