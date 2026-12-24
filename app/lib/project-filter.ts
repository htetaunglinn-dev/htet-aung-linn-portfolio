/** Tags used by at least two projects, most used first, so every filter is worth clicking. */
export function getSharedTags(projects: ReadonlyArray<{ tags: readonly string[] }>): string[] {
  const counts = new Map<string, number>();
  for (const { tags } of projects) for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag);
}
