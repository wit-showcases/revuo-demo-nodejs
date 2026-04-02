import { Router } from "express";
import { db } from "../db";

export const analyticsRouter = Router();

// N+1 query — fetches all posts, then queries comments for each
analyticsRouter.get("/post-stats", async (_req, res) => {
  const posts = await db.post.findMany();

  const stats = [];
  for (const post of posts) {
    const commentCount = await db.comment.count({
      where: { postId: post.id },
    });
    const author = await db.user.findUnique({
      where: { id: post.authorId },
    });
    stats.push({
      postId: post.id,
      title: post.title,
      author: author?.name,
      commentCount,
      contentLength: post.content.length,
    });
  }

  res.json(stats);
});

// Loads entire table into memory, does aggregation in JS instead of DB
analyticsRouter.get("/summary", async (_req, res) => {
  const allPosts = await db.post.findMany({
    include: { comments: true, author: true },
  });

  const authorStats: Record<string, { posts: number; comments: number; totalLength: number }> = {};

  for (const post of allPosts) {
    const authorName = post.author.name;
    if (!authorStats[authorName]) {
      authorStats[authorName] = { posts: 0, comments: 0, totalLength: 0 };
    }
    authorStats[authorName].posts += 1;
    authorStats[authorName].comments += post.comments.length;
    authorStats[authorName].totalLength += post.content.length;
  }

  // Sorting in JS instead of DB
  const sorted = Object.entries(authorStats)
    .sort(([, a], [, b]) => b.posts - a.posts)
    .map(([name, s]) => ({ name, ...s, avgLength: Math.round(s.totalLength / s.posts) }));

  res.json(sorted);
});

// No pagination, no limit — returns unbounded data
analyticsRouter.get("/recent-activity", async (_req, res) => {
  const comments = await db.comment.findMany({
    include: {
      author: true,
      post: { include: { author: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(comments);
});

// Synchronous blocking computation in request handler
analyticsRouter.get("/word-frequency", async (_req, res) => {
  const posts = await db.post.findMany();
  const freq: Record<string, number> = {};

  for (const post of posts) {
    const words = (post.title + " " + post.content).toLowerCase().split(/\s+/);
    for (const word of words) {
      const clean = word.replace(/[^a-z]/g, "");
      if (clean.length > 2) {
        freq[clean] = (freq[clean] || 0) + 1;
      }
    }
  }

  const sorted = Object.entries(freq)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 100);

  res.json(sorted);
});
