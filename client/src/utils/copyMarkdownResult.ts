export type ResultFieldMap = Record<string, string>;

export const PRETTYFORMAT = (key: string) =>
  key.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const verifyEmpty = (v: unknown): boolean =>
  v === null ||
  v === undefined ||
  v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && v !== null && Object.keys(v).length === 0);

export function formatAsMarkdown(
  title: string,
  entries: [string, unknown][],
  labels: ResultFieldMap,
): string {
  const lines: string[] = [`## ${title}`, ""];
  for (const [k, v] of entries) {
    if (verifyEmpty(v)) continue;
    const label = labels[k] ?? PRETTYFORMAT(k);
    if (Array.isArray(v)) {
      lines.push(`### ${label}`);
      for (const item of v) {
        lines.push(`- ${String(item)}`);
      }
      lines.push("");
    } else {
      lines.push(`**${label}:** ${String(v)}`);
      lines.push("");
    }
  }
  return lines.join("\n").trim();
}
