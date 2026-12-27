// The site serves its images as files and never asks for one to be resized. With an endpoint of its
// own, the Amplify adapter does not publish its optimizer at /_image (ADR-003), and this one says
// what the hosting said there before.
import type { APIRoute } from "astro";

export const prerender = false;

export const ALL: APIRoute = () =>
  new Response("Not Found", { status: 404, headers: { "content-type": "text/plain", "cache-control": "no-store" } });
