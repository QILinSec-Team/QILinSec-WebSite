import { defineCollection, z } from "astro:content";

const announcements = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    category: z.enum(["招新", "比赛", "活动", "站点", "通知"]),
    pinned: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
  }),
});

const posts = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { announcements, posts };
