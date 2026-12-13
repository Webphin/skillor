import {createDiscoveryService,publicDiscovery} from '../services/public-discovery'
import {referenceRepository} from '../services/reference-content'
import {isReview} from './review-session'
import type {H3Event} from 'h3'
const referenceDiscovery=createDiscoveryService(referenceRepository,true)
export function discoveryFor(event:H3Event){return isReview(event)?referenceDiscovery:publicDiscovery}
