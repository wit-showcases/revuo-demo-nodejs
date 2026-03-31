import { Router } from "express";
import { z } from "zod";
import { db } from "../db";

export const postsRouter = Router();

const CreatePostSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  authorId: z.number().int().positive(),
});

postsRouter.get("/", async (_req, res) => {
  const posts = await db.post.findMany({
    include: { author: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  res.json(posts);
});

postsRouter.get("/:id", async (req, res) => {
  const post = await db.post.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      author: { select: { id: true, name: true } },
      comments: { include: { author: { select: { name: true } } } },
    },
  });
  if (!post) return res.status(404).json({ error: "Post not found" });
  res.json(post);
});

postsRouter.post("/", async (req, res) => {
  const parsed = CreatePostSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const post = await db.post.create({ data: parsed.data });
  res.status(201).json(post);
});
