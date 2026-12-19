import {discoverable} from './discovery.ts'
import type {PublicRecord} from '../../types/discovery.ts'

/** A signed-in session is necessary but not sufficient for an article asset.
 * Drafts, archived records and invalid metadata must never expose downloads.
 * Callers must also authenticate the session before querying the asset body.
 */
export function eligiblePublishedAsset(record:PublicRecord|null|undefined):boolean {
 return !!record && discoverable(record,true)
}
