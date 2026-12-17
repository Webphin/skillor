import type {
  DetailRequest,
  PublicRecord,
  SearchPage,
  SearchRequest,
} from "../discovery.ts";

/** Only safe published metadata crosses this interface. */
export interface PublicDiscoveryRepository {
  search(request: SearchRequest): Promise<SearchPage>;
  detail(request: DetailRequest): Promise<readonly PublicRecord[]>;
}
