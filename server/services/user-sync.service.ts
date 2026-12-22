import { prisma } from "../utils/db";
import { reviewTargetConfirmed } from '../../shared/site/auth-review'
import { syncDevelopmentAccount } from './development-account'

import type { Auth0User } from '../../types/server/auth.ts'

let reconstructedAccountReady = false
export async function syncUser(user: Auth0User, developmentReview = false) {
  if (!user.sub) {
    throw new Error("Auth0 subject is missing");
  }

  if (developmentReview) {
    if (!reviewTargetConfirmed(process.env)) throw new Error('Development account target not verified')
    if (!reconstructedAccountReady) {
      const [state] = await prisma.$queryRaw<Record<string, boolean>[]>`
        SELECT to_regclass('public.skillor_account') IS NOT NULL AS ready
      `
      reconstructedAccountReady = state?.ready === true
    }
    if (reconstructedAccountReady) return syncDevelopmentAccount(prisma, user)
  }

  return prisma.user.upsert({
    where: {
      auth0Id: user.sub,
    },

    create: {
      auth0Id: user.sub,
      email: user.email ?? null,
      name: user.name ?? null,
      picture: user.picture ?? null,
    },

    update: {
      email: user.email ?? null,
      name: user.name ?? null,
      picture: user.picture ?? null,
    },
  });
}
