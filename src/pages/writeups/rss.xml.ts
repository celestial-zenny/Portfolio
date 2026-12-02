import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";
import { site } from "@/data/site";

export async function GET(context: APIContext) {
  const entries = (await getCollection("writeups")).sort((a, b) => a.data.order - b.data.order);
  return rss({
    title: `Write-ups · ${site.name}`,
    description: "How I built my security tools and what broke along the way.",
    site: context.site ?? site.url,
    items: entries.map((e) => ({
      title: e.data.title,
      description: e.data.summary,
      link: `/writeups/${e.id}/`,
      categories: [e.data.kind, ...e.data.stack],
    })),
    customData: "<language>en</language>",
  });
}
