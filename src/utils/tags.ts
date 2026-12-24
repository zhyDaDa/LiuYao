export function normalizeTags(tags: string[]): string[] {
  const result: string[] = [];
  for (const raw of tags) {
    const tag = raw.trim().replace(/^#+/, "");
    if (!tag || result.includes(tag)) continue;
    result.push(tag);
  }
  return result;
}