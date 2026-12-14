import {createDiscoveryService,publicDiscovery} from '../services/public-discovery'
import {referenceRepository} from '../services/reference-content'
import {pgReferenceRepository} from '../services/pg-reference'
import type {H3Event} from 'h3'
const fixtureDiscovery=createDiscoveryService(referenceRepository,true)
const pgDiscovery=createDiscoveryService(pgReferenceRepository,true)
export function referenceFor(event:H3Event){
 const cfg=useRuntimeConfig(event)
 if(cfg.reviewAuth)return pgReferenceRepository
 if(cfg.reviewPublicOnly)return referenceRepository
 return null
}
export function discoveryFor(event:H3Event){const cfg=useRuntimeConfig(event);return cfg.reviewAuth?pgDiscovery:cfg.reviewPublicOnly?fixtureDiscovery:publicDiscovery}
