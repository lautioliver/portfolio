import rss from "@astrojs/rss";
import { SITE_NAME, ui, type Locale } from "../i18n";
import { publishedIn } from "./content";

export async function feed(locale: Locale, site: URL | undefined) {
  const notes = await publishedIn("notes", locale);
  return rss({
    title: SITE_NAME,
    description: ui[locale].intro[0],
    site: new URL(ui[locale].home, site),
    customData: `<language>${locale}</language>`,
    items: notes.map(({ entry, path }) => ({
      title: entry.data.title,
      description: entry.data.summary,
      pubDate: "date" in entry.data ? entry.data.date : undefined,
      link: path,
    })),
  });
}
