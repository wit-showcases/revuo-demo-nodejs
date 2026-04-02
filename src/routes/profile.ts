import { Router } from "express";
import { z } from "zod";
import { db } from "../db";

export const profileRouter = Router();

const UpdateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
});

profileRouter.get("/:id", async (req, res) => {
  const user = await db.user.findUnique({
    where: { id: Number(req.params.id) },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      _count: { select: { posts: true, comments: true } },
    },
  });

  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

profileRouter.patch("/:id", async (req, res) => {
  const parsed = UpdateProfileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const user = await db.user.update({
      where: { id: Number(req.params.id) },
      data: parsed.data,
      select: { id: true, name: true, email: true },
    });
    res.json(user);
  } catch {
    res.status(404).json({ error: "User not found" });
  }
});

profileRouter.get("/:id/posts", async (req, res) => {
  const posts = await db.post.findMany({
    where: {
      authorId: Number(req.params.id),
      published: true,
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      title: true,
      createdAt: true,
      _count: { select: { comments: true } },
    },
  });
  res.json(posts);
});
