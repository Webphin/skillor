import { discoveryFor } from '../../../utils/discovery-for'
import type { FeaturedDiscoveryResponse } from '../../../../types/discovery'

export default defineEventHandler(async (event): Promise<FeaturedDiscoveryResponse> => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return discoveryFor(event).featured()
})
