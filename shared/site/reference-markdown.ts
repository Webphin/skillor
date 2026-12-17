import type { ReferenceBlock } from "../../types/markdown.ts";
// D004 development package dialect: headings, paragraphs, unordered lists,
// and pipe tables. HTML and component syntax remain inert text.
export function referenceBlocks(source: string): ReferenceBlock[] {
  const lines = source.slice(0, 200000).replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReferenceBlock[] = [];
  let i = 0;
  const cells = (v: string) =>
    v
      .trim()
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((s) => s.trim());
  while (i < lines.length) {
    const line = (lines[i] ?? "").trim();
    if (!line) {
      i++;
      continue;
    }
    if (/^#{1,3}\s+/.test(line)) {
      blocks.push({
        kind: "heading",
        text: line.replace(/^#{1,3}\s+/, ""),
        id: "reference-section-" + (blocks.length + 1),
      });
      i++;
      continue;
    }
    if (
      line.startsWith("|") &&
      lines[i + 1]?.trim().startsWith("|") &&
      cells(lines[i + 1] ?? "").every((s) => /^:?-{3,}:?$/.test(s))
    ) {
      const headers = cells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        const row = cells(lines[i++] ?? "");
        if (row.length === headers.length) rows.push(row);
      }
      blocks.push({ kind: "table", headers, rows });
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? "").trim()))
        items.push((lines[i++] ?? "").trim().replace(/^[-*]\s+/, ""));
      blocks.push({ kind: "list", items });
      continue;
    }
    const paragraph = [line];
    i++;
    while (
      i < lines.length &&
      (lines[i] ?? "").trim() &&
      !/^(#{1,3}\s+|[-*]\s+|\|)/.test((lines[i] ?? "").trim())
    )
      paragraph.push((lines[i++] ?? "").trim());
    blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
  }
  return blocks;
}
