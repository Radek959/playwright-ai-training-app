/**
 * Unique, human-readable test data. Every test creates its own data with a
 * unique suffix, so tests never depend on each other or on the seed data and
 * can safely run in parallel against the same in-memory backend.
 */
export function uniqueSuffix(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function uniqueTitle(prefix: string): string {
  return `${prefix} ${uniqueSuffix()}`;
}
