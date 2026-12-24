import { source } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  PageLastUpdate,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { notFound } from 'next/navigation';
import { eagerFirstImage, getMDXComponents } from '@/components/mdx';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { getPageImageUrl, getPageMarkdownUrl, getPageUrl, gitConfig } from '@/lib/shared';
import { JsonLd } from '@/components/json-ld';
import { getBreadcrumbJsonLd, getTechArticleJsonLd, organizationJsonLd, websiteJsonLd } from '@/lib/json-ld';
import { getLastModified } from '@/lib/last-modified';

// Exposes the table of contents (and its mobile popover) as a navigation landmark.
const tocContainer = { role: 'navigation', 'aria-label': 'On this page' };

export default async function Page(props: PageProps<'/docs/[[...slug]]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdownUrl = getPageMarkdownUrl(page).url;
  const lastModified = getLastModified(page);

  return (
    <>
      <JsonLd data={getTechArticleJsonLd(page, lastModified)} />
      <JsonLd data={organizationJsonLd} />
      <JsonLd data={websiteJsonLd} />
      {page.slugs.length > 0 && <JsonLd data={getBreadcrumbJsonLd(page)} />}
      <DocsPage
        toc={page.data.toc}
        full={page.data.full}
        tableOfContent={{ container: tocContainer }}
        tableOfContentPopover={{ container: tocContainer }}
      >
        <DocsTitle>{page.data.title}</DocsTitle>
        <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
        <div className="flex flex-row gap-2 items-center border-b pb-6">
          <MarkdownCopyButton markdownUrl={markdownUrl} />
          <ViewOptionsPopover
            markdownUrl={markdownUrl}
            githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/${gitConfig.dir}/${page.path}`}
          />
        </div>
        <DocsBody>
          <MDX
            components={getMDXComponents({
              // this allows you to link to other pages with relative file paths
              a: createRelativeLink(source, page),
              img: eagerFirstImage(),
            })}
          />
        </DocsBody>
        {lastModified && <PageLastUpdate date={lastModified} />}
      </DocsPage>
    </>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: PageProps<'/docs/[[...slug]]'>): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      canonical: getPageUrl(page),
    },
    openGraph: {
      url: getPageUrl(page),
      images: getPageImageUrl(page).url,
    },
  };
}
