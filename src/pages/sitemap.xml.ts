// Written by hand: translations have different slugs, so they are paired by their `key`.
import type { APIRoute } from "astro";
import { sitePages } from "../lib/content";

export const GET: APIRoute = async ({ site }) => {
  const absolute = (path: string) => new URL(path, site).href;
  const urls = (await sitePages()).map(({ path, alternates }) => {
    const links = Object.entries(alternates)
      .map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${absolute(href)}"/>`)
      .join("");
    return `<url><loc>${absolute(path)}</loc>${links}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>\n`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
