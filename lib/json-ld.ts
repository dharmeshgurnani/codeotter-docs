import { appName, docsRoute, getPageImageUrl, getPageUrl, productRepo, siteUrl, websiteUrl } from './shared';

const founderUrl = 'https://github.com/dharmeshgurnani';
const docsUrl = `${siteUrl}${docsRoute}`;
const websiteId = `${siteUrl}/#website`;

// Emitted on every docs page, next to that page's TechArticle.
export const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'CodeOtter',
  alternateName: ['Code Otter'],
  url: websiteUrl,
  logo: `${websiteUrl}/assets/android-chrome-512x512.png`,
  founder: {
    '@type': 'Person',
    name: 'Dharmesh Gurnani',
    url: founderUrl,
    sameAs: [founderUrl],
  },
  sameAs: [productRepo, founderUrl],
};

// Emitted on every docs page; each TechArticle points at it with isPartOf.
export const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': websiteId,
  name: `${appName} Docs`,
  url: docsUrl,
  inLanguage: 'en',
  publisher: {
    '@type': 'Organization',
    name: 'CodeOtter',
    url: websiteUrl,
  },
};

// dateModified is the page's last commit date in the product repo (lib/last-modified.ts). There is no
// datePublished: nothing records when a page first went live, so any value here would be invented.
export function getTechArticleJsonLd(
  page: {
    url: string;
    slugs: string[];
    data: { title: string; description?: string };
  },
  lastModified?: Date,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: page.data.title,
    description: page.data.description,
    url: getPageUrl(page),
    image: `${siteUrl}${getPageImageUrl(page).url}`,
    ...(lastModified && { dateModified: lastModified.toISOString() }),
    inLanguage: 'en',
    isPartOf: { '@id': websiteId },
    author: {
      '@type': 'Person',
      name: 'Dharmesh Gurnani',
      url: founderUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'CodeOtter',
      url: websiteUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${websiteUrl}/assets/codeotter-icon.svg`,
        width: 512,
        height: 512,
      },
    },
  };
}

// Docs > page. The sidebar sections in meta.json are headings without pages of their own, so they are not
// breadcrumb levels. Not emitted for the docs home, which is the first level itself.
export function getBreadcrumbJsonLd(page: { url: string; data: { title: string } }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: `${appName} Docs`, item: docsUrl },
      { '@type': 'ListItem', position: 2, name: page.data.title, item: getPageUrl(page) },
    ],
  };
}
