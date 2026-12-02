import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const writeups = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/writeups" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    kind: z.enum(["project", "lab"]),
    /** Project name in site.ts this write-up belongs to, if any. */
    project: z.string().optional(),
    stack: z.array(z.string()),
    repo: z.string().url().optional(),
    order: z.number(),
  }),
});

export const collections = { writeups };
