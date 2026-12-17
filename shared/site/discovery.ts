// D004 public discovery and URL contracts. The later persistence adapter owns
// authoritative record retrieval. This module never exposes protected bodies.
import {
  boundedQuery,
  contentPath,
  isPublicId,
  isSlug,
  lessonPath,
  searchTypes,
} from "./navigation.ts";

import type { SearchType, SectionKey } from "../../types/navigation.ts";
import type {
  PublicRecord,
  SearchScope,
  SearchRequest,
  PublicResult,
  DetailRequest,
  SearchPage,
  DetailResolution,
} from "../../types/discovery.ts";
const sectionByType: Record<SearchType, SectionKey> = {
  course: "learn",
  lesson: "learn",
  article: "articles",
  career: "careers",
  project: "projects",
  webinar: "webinars",
  resource: "resources",
};
const isType = (v: unknown): v is SearchType =>
  typeof v === "string" && searchTypes.some((type) => type === v);
export const isSection = (v: unknown): v is SectionKey =>
  typeof v === "string" &&
  Object.values(sectionByType).some((section) => section === v);
export const PAGE_SIZE = 20;
export function normalizeSearch(
  input: Record<string, unknown>,
  scope: SearchScope = "",
): SearchRequest {
  if (scope && !isSection(scope)) throw Error("Invalid scope");
  const type =
    isType(input.type) && (!scope || sectionByType[input.type] === scope)
      ? input.type
      : "";
  const page =
    typeof input.page === "string" && /^[1-9][0-9]{0,3}$/.test(input.page)
      ? Math.min(Number(input.page), 100)
      : 1;
  const category =
    typeof input.category === "string"
      ? input.category.trim().slice(0, 120)
      : "";
  const eventStatus =
    scope === "webinars" &&
    (input.eventStatus === "upcoming" || input.eventStatus === "previous")
      ? input.eventStatus
      : undefined;
  return {
    q: boundedQuery(input.q),
    type,
    scope,
    page,
    ...(category ? { category } : {}),
    ...(eventStatus ? { eventStatus } : {}),
  };
}
export function discoverable(
  r: PublicRecord,
  allowDevelopment = false,
): boolean {
  return (
    r.publication === "published" &&
    (r.visibility === "reviewed" ||
      (allowDevelopment && r.visibility === "development")) &&
    isType(r.type) &&
    isPublicId(r.publicId) &&
    isSlug(r.slug) &&
    typeof r.title === "string" &&
    r.title.trim().length > 0
  );
}
function parentOf(
  r: PublicRecord,
  records: readonly PublicRecord[],
  allowDevelopment = false,
) {
  const id = r.coursePublicId;
  if (!isPublicId(id)) return undefined;
  return records.find(
    (p) =>
      p.type === "course" &&
      p.publicId.toLowerCase() === id.toLowerCase() &&
      discoverable(p, allowDevelopment),
  );
}
export function publicResult(
  r: PublicRecord,
  records: readonly PublicRecord[],
  allowDevelopment = false,
): PublicResult | null {
  if (!discoverable(r, allowDevelopment)) return null;
  let url: string;
  if (r.type === "lesson") {
    const parent = parentOf(r, records, allowDevelopment);
    if (!parent) return null;
    url = lessonPath(parent.publicId, parent.slug, r.publicId, r.slug);
  } else url = contentPath(sectionByType[r.type], r.publicId, r.slug);
  return {
    type: r.type,
    title: r.title.slice(0, 240),
    summary: r.summary.slice(0, 320),
    url,
  };
}
export function searchRecords(
  records: readonly PublicRecord[],
  req: SearchRequest,
  allowDevelopment = false,
): SearchPage {
  const q = req.q.toLowerCase();
  const matching = records.filter(
    (r) =>
      discoverable(r, allowDevelopment) &&
      (!req.scope || sectionByType[r.type] === req.scope) &&
      (!req.type || r.type === req.type) &&
      (!req.category || r.classification.includes(req.category)) &&
      (!req.eventStatus || r.eventStatus === req.eventStatus) &&
      (!q ||
        [r.title, r.summary, ...r.classification].some((v) =>
          v.toLowerCase().includes(q),
        )),
  );
  const results = matching
    .map((r) => publicResult(r, records, allowDevelopment))
    .filter((r): r is PublicResult => r !== null);
  results.sort(
    (a, b) =>
      Number(b.title.toLowerCase().includes(q)) -
        Number(a.title.toLowerCase().includes(q)) ||
      a.title.localeCompare(b.title) ||
      a.url.localeCompare(b.url),
  );
  const start = (req.page - 1) * PAGE_SIZE;
  const categories = [
    ...new Set(
      records
        .filter(
          (r) =>
            discoverable(r, allowDevelopment) &&
            (!req.scope || sectionByType[r.type] === req.scope) &&
            (!req.type || r.type === req.type),
        )
        .flatMap((r) => r.classification),
    ),
  ].sort();
  return {
    items: results.slice(start, start + PAGE_SIZE),
    total: results.length,
    page: req.page,
    pageSize: PAGE_SIZE,
    categories,
  };
}
export function resolveDetail(
  records: readonly PublicRecord[],
  req: DetailRequest,
  authenticated = false,
  allowDevelopment = false,
): DetailResolution {
  const missing = { status: "not-found" as const };
  if (!isSection(req.section) || !isPublicId(req.publicId) || !isSlug(req.slug))
    return missing;
  const nested =
    req.coursePublicId !== undefined || req.courseSlug !== undefined;
  if (
    nested &&
    (req.section !== "learn" ||
      !isPublicId(req.coursePublicId) ||
      !isSlug(req.courseSlug))
  )
    return missing;
  const r = records.find(
    (item) =>
      discoverable(item, allowDevelopment) &&
      sectionByType[item.type] === req.section &&
      item.publicId.toLowerCase() === req.publicId.toLowerCase() &&
      (nested ? item.type === "lesson" : item.type !== "lesson"),
  );
  if (!r) return missing;
  const result = publicResult(r, records, allowDevelopment);
  if (!result) return missing;
  const parent =
    r.type === "lesson" ? parentOf(r, records, allowDevelopment) : undefined;
  if (
    nested &&
    (!parent ||
      parent.publicId.toLowerCase() !== req.coursePublicId?.toLowerCase())
  )
    return missing;
  const protectedContent =
    r.access === "authenticated" || parent?.access === "authenticated";
  const requested = nested
    ? "/learn/" +
      req.coursePublicId +
      "/" +
      req.courseSlug +
      "/lessons/" +
      req.publicId +
      "/" +
      req.slug
    : "/" + req.section + "/" + req.publicId + "/" + req.slug;
  if (protectedContent && !authenticated)
    return { status: "sign-in" as const, returnTo: result.url };
  if (requested !== result.url)
    return { status: "redirect" as const, location: result.url };
  const sectionLabel = (
    {
      learn: "Learn",
      articles: "Articles",
      careers: "Careers",
      projects: "Projects",
      webinars: "Webinars",
      resources: "Resources",
    } as const
  )[req.section];
  const breadcrumbs = [
    { label: "Home", to: "/" },
    { label: sectionLabel, to: "/" + req.section },
    ...(parent
      ? [
          {
            label: parent.title,
            to: contentPath("learn", parent.publicId, parent.slug),
          },
        ]
      : []),
    { label: result.title },
  ];
  return { status: "found" as const, metadata: result, breadcrumbs };
}
