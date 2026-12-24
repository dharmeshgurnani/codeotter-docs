import { llms, loader } from 'fumadocs-core/source';
import { appName, docsContentRoute, docsImageRoute, docsRoute, siteDescription, siteUrl } from './shared';
import { defineDocs } from 'fumadocs-mdx/macro';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';

const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: pageSchema,
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema,
  },
});

// See https://fumadocs.dev/docs/headless/source-api for more info
export const source = loader({
  baseUrl: docsRoute,
  source: docs.toFumadocsSource(),
  plugins: [],
});

// llms.txt: a summary, one H2 per sidebar section and absolute links (https://llmstxt.org). Fumadocs' own
// index renders sections as bold list items with relative links.
type TreeNode = ReturnType<typeof source.getPageTree>['children'][number];

function llmsLines(nodes: TreeNode[]): string[] {
  return nodes.flatMap((node): string[] => {
    if (node.type === 'separator') return ['', `## ${typeof node.name === 'string' ? node.name : ''}`];
    if (node.type === 'folder') return llmsLines(node.index ? [node.index, ...node.children] : node.children);
    const page = source.getNodePage(node);
    if (!page) return [];
    const description = page.data.description ? `: ${page.data.description}` : '';
    return [`- [${page.data.title}](${siteUrl}${page.url})${description}`];
  });
}

export function llmsIndex() {
  return [`# ${appName}`, '', `> ${siteDescription}`, ...llmsLines(source.getPageTree().children), ''].join('\n');
}

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText('processed')}`,
});
