import { randomBytes } from "node:crypto";
import { isPublicId, isSlug, searchTypes } from "./navigation.ts";
export function uuidv7(now = Date.now()) {
  if (!Number.isSafeInteger(now) || now < 0 || now >= 2 ** 48)
    throw Error("Invalid UUIDv7 timestamp");
  const b = randomBytes(16);
  b.writeUIntBE(now, 0, 6);
  b[6] = (b.readUInt8(6) & 15) | 112;
  b[8] = (b.readUInt8(8) & 63) | 128;
  const h = b.toString("hex");
  return (
    h.slice(0, 8) +
    "-" +
    h.slice(8, 12) +
    "-" +
    h.slice(12, 16) +
    "-" +
    h.slice(16, 20) +
    "-" +
    h.slice(20)
  );
}
export function validateReferencePackage(value: unknown) {
  if (!Array.isArray(value) || !value.length || value.length > 1000)
    throw Error("Expected a bounded reference package");
  const ids = new Set<string>();
  for (const r of value) {
    if (
      !r ||
      typeof r !== "object" ||
      !isPublicId(r.publicId) ||
      ids.has(r.publicId.toLowerCase()) ||
      !isSlug(r.slug) ||
      !searchTypes.includes(r.type) ||
      r.visibility !== "development" ||
      !["published", "draft", "archived"].includes(r.publication) ||
      !["open", "authenticated"].includes(r.access) ||
      typeof r.title !== "string" ||
      !r.title.trim() ||
      r.title.length > 240 ||
      typeof r.summary !== "string" ||
      r.summary.length > 320 ||
      !Array.isArray(r.classification) ||
      !r.classification.every(
        (x: unknown) => typeof x === "string" && x.length <= 120,
      ) ||
      !Array.isArray(r.body) ||
      !r.body.every((x: unknown) => typeof x === "string") ||
      typeof r.markdown !== "string" ||
      r.markdown.length > 200000
    )
      throw Error("Invalid development record");
    if (
      r.download !== undefined &&
      (!["resource", "webinar"].includes(r.type) ||
        typeof r.download !== "string" ||
        r.download.length > 200000)
    )
      throw Error("Invalid development download");
    if (
      r.type === "webinar" &&
      !["upcoming", "previous"].includes(r.eventStatus)
    )
      throw Error("Invalid reference webinar state");
    if (r.type !== "webinar" && r.eventStatus !== undefined)
      throw Error("Unexpected webinar state");
    ids.add(r.publicId.toLowerCase());
  }
  for (const r of value) {
    if (
      r.type === "lesson" &&
      !value.some((c) => c.type === "course" && c.publicId === r.coursePublicId)
    )
      throw Error("Lesson without valid course");
    if (r.type !== "lesson" && r.coursePublicId !== undefined)
      throw Error("Unexpected course relation");
    if (
      r.modules !== undefined &&
      (r.type !== "course" ||
        !Array.isArray(r.modules) ||
        r.modules.some(
          (m: unknown) =>
            !m ||
            typeof m !== "object" ||
            !("title" in m) ||
            !("lessons" in m) ||
            typeof m.title !== "string" ||
            !Array.isArray(m.lessons) ||
            m.lessons.some(
              (id: unknown) =>
                !value.some(
                  (l) =>
                    l.type === "lesson" &&
                    l.coursePublicId === r.publicId &&
                    l.publicId === id,
                ),
            ),
        ))
    )
      throw Error("Invalid course modules");
  }
  return value;
}
