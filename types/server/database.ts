import type { PrismaClient } from "@prisma/client";
import type { PublicRecord } from "../discovery.ts";
import type { ReferenceRecord } from "./content.ts";

export interface PrismaGlobal {
  prisma?: PrismaClient;
}
export interface ReferencePayloadRow {
  payload: PublicRecord;
}
export interface ReferenceMarkdownRow {
  payload: ReferenceRecord;
  markdown: string;
}
