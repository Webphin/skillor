import {createDiscoveryService,publicDiscovery} from '../services/public-discovery'
import {d005Fixture} from '../services/d005-fixture'
import {d005Postgres} from '../services/d005-postgres'
import type {H3Event} from 'h3'
const fixtureDiscovery=createDiscoveryService(d005Fixture,true)
const pgDiscovery=createDiscoveryService(d005Postgres,true)
export function referenceFor(event:H3Event){
 const cfg=useRuntimeConfig(event)
 return cfg.reviewAuth?d005Postgres:cfg.reviewPublicOnly?d005Fixture:null
}
export function discoveryFor(event:H3Event){const cfg=useRuntimeConfig(event);return cfg.reviewAuth?pgDiscovery:cfg.reviewPublicOnly?fixtureDiscovery:publicDiscovery}
