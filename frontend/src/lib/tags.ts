/** Splits pasted or typed text on commas and newlines. */
export function splitTags(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Appends tags, trimming, truncating, and skipping case-insensitive duplicates. */
export function addTags(current: string[], incoming: string[], max: number, maxLength: number): string[] {
  const seen = new Set(current.map((t) => t.toLowerCase()));
  const next = [...current];
  for (const raw of incoming) {
    const tag = raw.slice(0, maxLength).trim();
    if (!tag || seen.has(tag.toLowerCase()) || next.length >= max) continue;
    seen.add(tag.toLowerCase());
    next.push(tag);
  }
  return next;
}
