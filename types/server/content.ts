import type { PublicRecord } from "../discovery.ts";

export interface ReferenceSection {
  title: string;
  paragraphs: readonly string[];
  table?: { headers: readonly string[]; rows: readonly (readonly string[])[] };
}
export interface ReferenceModule {
  title: string;
  lessons: readonly string[];
}
export interface ReferenceRecord extends PublicRecord {
  body: readonly string[];
  markdown?: string;
  download?: string;
  sections?: readonly ReferenceSection[];
  modules?: readonly ReferenceModule[];
}
