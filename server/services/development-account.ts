import type { PrismaClient } from '@prisma/client'
import type { DatabaseClient } from '../../types/server/database.ts'
import type { Auth0User } from '../../types/server/auth.ts'

export function syncLegacyAccount(db: DatabaseClient, user: Auth0User) {
  if (!user.sub) throw new Error('Auth0 subject is missing')
  const profile = {
    email: user.email ?? null,
    name: user.name ?? null,
    picture: user.picture ?? null,
  }
  return db.user.upsert({
    where: { auth0Id: user.sub },
    create: { auth0Id: user.sub, ...profile },
    update: profile,
  })
}

export function syncDevelopmentAccount(db: DatabaseClient, user: Auth0User) {
  if (!user.sub) throw new Error('Auth0 subject is missing')
  const profile = {
    email: user.email ?? null,
    displayName: user.name ?? null,
    pictureUrl: user.picture ?? null,
  }
  return db.skillorAccount.upsert({
    where: { authSubject: user.sub },
    create: { authSubject: user.sub, ...profile },
    update: profile,
  })
}

// Hold a shared revision lock through both storage detection and the write.
// Other review account syncs can proceed concurrently; cutover must wait.
export function syncReviewAccount(db: PrismaClient, user: Auth0User) {
  return db.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock_shared(705010) IS NULL AS locked`
    const [state] = await tx.$queryRaw<Record<string, boolean>[]>`
      SELECT to_regclass('public.skillor_account') IS NOT NULL AS ready
    `
    return state?.ready
      ? syncDevelopmentAccount(tx, user)
      : syncLegacyAccount(tx, user)
  }, { isolationLevel: 'ReadCommitted', timeout: 15000 })
}
