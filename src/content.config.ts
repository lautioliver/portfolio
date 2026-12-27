import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { topics, type Topic } from "./i18n";

const entry = z.object({
  title: z.string(),
  summary: z.string(),
  // Same value in every language of one piece: it pairs the translations.
  key: z.string(),
  draft: z.boolean().default(false),
});

const cases = defineCollection({
  loader: glob({ pattern: "{en,es}/*.md", base: "./src/content/cases" }),
  schema: entry,
});

// A published note needs a date for its page and feed, and a topic for the engineering section; a draft may lack both.
const notes = defineCollection({
  loader: glob({ pattern: "{en,es}/*.md", base: "./src/content/notes" }),
  schema: entry
    // An empty `date:` is null in YAML, which would be coerced to 1970.
    .extend({
      date: z.preprocess((value) => value ?? undefined, z.coerce.date().optional()),
      topic: z.enum(Object.keys(topics) as [Topic, ...Topic[]]).optional(),
    })
    .refine((note) => note.draft || note.date, { message: "A published note needs a date", path: ["date"] })
    .refine((note) => note.draft || note.topic, { message: "A published note needs a topic", path: ["topic"] }),
});

export const collections = { cases, notes };
