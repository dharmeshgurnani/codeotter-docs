import { createGetUrl } from 'fumadocs-core/source';

export const appName = 'CodeOtter';
export const siteUrl = 'https://docs.codeotter.io';
export const websiteUrl = 'https://codeotter.io';
export const docsRoute = '/docs';
export const docsImageRoute = '/og/docs';
export const docsContentRoute = '/llms.mdx/docs';
export const siteDescription =
  'Documentation for CodeOtter, the self-hosted AI pull request reviewer: Docker deployment, BYOK providers, local GGUF models, CI triage and the CLI.';

// The product repository (header GitHub link).
export const productRepo = 'https://github.com/dharmeshgurnani/CodeOtter';

// Where page sources live ("Edit on GitHub" links). Pages are written in the public
// product repo's docs/ folder and synced into content/docs by .github/workflows/sync-docs.yml.
export const gitConfig = {
  user: 'dharmeshgurnani',
  repo: 'CodeOtter',
  branch: 'main',
  dir: 'docs',
};

const getContentUrl = createGetUrl(docsContentRoute);

export function getPageMarkdownUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, 'content.md'];

  return { segments, url: getContentUrl(segments, page.locale) };
}

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, 'image.png'];

  return { segments, url: getImageUrl(segments, page.locale) };
}

export function getPageUrl(page: { url: string }) {
  return `${siteUrl}${page.url}`;
}
