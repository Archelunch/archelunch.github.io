import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCatalogue, KIND_LABEL } from '../lib/catalogue';
import { REALM_OF } from '../site/shared/atlas';

export async function GET(context: APIContext) {
  const works = await getCatalogue();
  return rss({
    title: 'Pavlukhin Lab',
    description: 'New work by Michael Pavlukhin: shaders, sketches, video and games; open-weight language models and open-source experiments around DSPy; essays.',
    site: context.site!,
    // the links already end in their own slash (/code/#slug); don't append one after the hash
    trailingSlash: false,
    items: works.map((w) => {
      const d = w.entry.data;
      return {
        title: d.title,
        pubDate: d.date,
        description: `${KIND_LABEL[d.kind].one}. ${d.medium}. ${d.summary}`,
        // each work opens in its realm's viewer (Writing has no viewer: its entry is anchored)
        link: `/${REALM_OF[d.kind]}/#${w.slug}`,
        categories: [d.kind],
      };
    }),
  });
}
