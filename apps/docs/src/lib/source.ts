import { defineDocs } from 'fumadocs-mdx/macro';
import { llms, loader } from 'fumadocs-core/source';
import { openapi } from '@/lib/openapi';
import { iconsPlugin } from '@/components/icons';

const docs = defineDocs({
  dir: 'content/docs',
  docs: { postprocess: { includeProcessedMarkdown: true } },
});

export const source = loader(
  {
    docs: docs.toFumadocsSource(),
    openapi: await openapi.staticSource({ baseDir: 'api-reference', groupBy: 'tag', meta: true }),
  },
  { baseUrl: '/', plugins: [openapi.loaderPlugin(), iconsPlugin] }
);

export const docsLlms = llms(source, {
  renderPage: async (page) => {
    if (page.type === 'openapi') {
      return `# ${page.data.title} (${page.url})\n\n${page.data.description ?? ''}\n\nFull schema: /openapi.json`;
    }
    return `# ${page.data.title} (${page.url})\n\n${await page.data.getText('processed')}`;
  },
});
