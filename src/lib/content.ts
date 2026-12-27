// The only place that reads the content collections, so that drafts cannot reach a page, sitemap or feed.
import { getCollection, type CollectionEntry } from "astro:content";
import { locales, ui, type Locale } from "../i18n";

type Kind = "cases" | "notes";
export type Alternates = Partial<Record<Locale, string>>;

export interface Piece {
  entry: CollectionEntry<Kind>;
  locale: Locale;
  path: string;
  alternates: Alternates;
}

/** Published entries of a collection, in every language. */
export async function published(kind: Kind): Promise<Piece[]> {
  const entries = await getCollection(kind, ({ data }) => !data.draft);
  const pieces = entries.map((entry) => {
    const [locale, slug] = entry.id.split("/") as [Locale, string];
    const base = kind === "cases" ? ui[locale].workPath : ui[locale].notesPath;
    return { entry, locale, path: `${base}${slug}/` };
  });
  return pieces.map((piece) => ({
    ...piece,
    alternates: Object.fromEntries(
      pieces.filter((other) => other.entry.data.key === piece.entry.data.key).map((other) => [other.locale, other.path]),
    ),
  }));
}

/** Keys of the cases, newest first: a case has no date. One that is missing here goes before them. */
const caseOrder = ["review-stranger-code", "valid-payment"];

/** Published entries of one language, newest first. */
export async function publishedIn(kind: Kind, locale: Locale): Promise<Piece[]> {
  const time = (piece: Piece) => ("date" in piece.entry.data ? (piece.entry.data.date?.getTime() ?? 0) : 0);
  const place = (piece: Piece) => (kind === "cases" ? caseOrder.indexOf(piece.entry.data.key) : 0);
  return (await published(kind))
    .filter((piece) => piece.locale === locale)
    .sort((a, b) => place(a) - place(b) || time(b) - time(a));
}

/** Minutes to read a piece at 200 words per minute. A case also shows its summary, in the card. */
export function readingMinutes({ entry }: Piece): number {
  const text = `${entry.collection === "cases" ? entry.data.summary : ""} ${entry.body ?? ""}`;
  // A word has a letter or a number: Markdown marks and loose dashes do not count.
  const words = text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return Math.max(1, Math.ceil(words / 200));
}

/** Every indexable page, with its translations. */
export async function sitePages(): Promise<{ path: string; alternates: Alternates }[]> {
  const pieces = [...(await published("cases")), ...(await published("notes"))];
  const single = (["home", "engineeringPath"] as const).flatMap((page) => {
    const alternates: Alternates = Object.fromEntries(locales.map((locale) => [locale, ui[locale][page]]));
    return locales.map((locale) => ({ path: ui[locale][page], alternates }));
  });
  return [...single, ...pieces];
}

export async function paths(kind: Kind, locale: Locale) {
  return (await publishedIn(kind, locale)).map((piece) => ({
    params: { slug: piece.entry.id.split("/")[1] },
    props: { piece },
  }));
}
