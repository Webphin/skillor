import type { PrismaClient } from '@prisma/client'
import type { Auth0User } from '../../types/server/auth.ts'

export function syncDevelopmentAccount(db: PrismaClient, user: Auth0User) {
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
