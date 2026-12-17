import type {
  searchTypes,
  sections,
  supporting,
  socialPlatforms,
} from "../shared/site/navigation.ts";

// Derive from the authoritative runtime navigation tables instead of duplicating values.
export type SearchType = (typeof searchTypes)[number];
export type SectionKey = (typeof sections)[number]["key"];
export type SupportingPageKey = (typeof supporting)[number]["key"];
export type SocialPlatform = (typeof socialPlatforms)[number];
