import type { SearchType, SectionKey } from "./navigation.ts";

export type PublicationStatus = "draft" | "published" | "archived";
export type ContentVisibility = "reviewed" | "development";
export type ContentAccess = "open" | "authenticated";
export type WebinarStatus = "upcoming" | "previous";

/** Safe published discovery metadata; no protected body or attachment location. */
export interface PublicRecord {
  type: SearchType;
  publicId: string;
  slug: string;
  title: string;
  summary: string;
  classification: readonly string[];
  publication: PublicationStatus;
  visibility: ContentVisibility;
  access: ContentAccess;
  coursePublicId?: string;
  eventStatus?: WebinarStatus;
}

export type SearchScope = SectionKey | "";

export interface SearchRequest {
  q: string;
  type: SearchType | "";
  scope: SearchScope;
  page: number;
  category?: string;
  eventStatus?: WebinarStatus;
}

export interface PublicResult {
  type: SearchType;
  title: string;
  summary: string;
  url: string;
}

export interface SearchPage {
  items: PublicResult[];
  total: number;
  page: number;
  pageSize: number;
  categories: string[];
}

export type DiscoverySearchResponse =
  | { status: "unavailable"; request: SearchRequest }
  | (SearchPage & { status: "ready"; request: SearchRequest });

export interface DetailRequest {
  section: SectionKey;
  publicId: string;
  slug: string;
  coursePublicId?: string;
  courseSlug?: string;
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface FoundDetail {
  status: "found";
  metadata: PublicResult;
  breadcrumbs: BreadcrumbItem[];
}

export type DetailResolution =
  | { status: "not-found" }
  | { status: "sign-in"; returnTo: string }
  | { status: "redirect"; location: string }
  | FoundDetail;
