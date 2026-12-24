import dates from '@/content/last-modified.json';

// Last commit date of each page in the product repo, written by scripts/last-modified.mjs during the docs sync.
const lastModified: Record<string, string> = dates;

export function getLastModified(page: { path: string }): Date | undefined {
  const value = lastModified[page.path];
  return value ? new Date(value) : undefined;
}
