import { publishedContent, type PublishedContent } from "./published-media";

const empty: PublishedContent = { images: new Map(), videos: new Map(), texts: new Map() };

/** Published admin content for the public site. A database hiccup must never take the public pages down. */
export async function getPublishedContent(): Promise<PublishedContent> {
  try { return await publishedContent(); } catch (error) {
    console.error("Published CMS content unavailable; serving bundled content", error);
    return empty;
  }
}

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Replaces admin-published texts inside reference content. Plain strings are replaced when they equal the
 * original catalog text; HTML snapshots are replaced only where the original is a whole text node (`>text<`).
 */
export function applyTexts<T>(node: T, texts: Map<string, string>): T {
  if (!texts.size) return node;
  const walk = (value: unknown): unknown => {
    if (typeof value === "string") {
      const exact = texts.get(value);
      if (exact !== undefined) return exact;
      if (!value.includes("<")) return value;
      let html = value;
      for (const [from, to] of texts) {
        if (!html.includes(from)) continue;
        html = html.replace(new RegExp(">([ \\t\\r\\n]*)" + escapeRegExp(escapeHtml(from)) + "([ \\t\\r\\n]*)<", "g"), (_m, a, b) => ">" + a + escapeHtml(to) + b + "<");
      }
      return html;
    }
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]));
    return value;
  };
  return walk(node) as T;
}
