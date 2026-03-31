import { Router } from "express";
import { db } from "../db";

export const moderationRouter = Router();

// God function — does too many things in one handler
// Deep nesting, hard to follow control flow
// Mixed concerns (validation, business logic, notification, logging, DB)
moderationRouter.post("/review/:postId", async (req, res) => {
  try {
    const postId = Number(req.params.postId);
    const { action, reason, moderatorId } = req.body;

    if (!action) {
      return res.status(400).json({ error: "Action is required" });
    }
    if (!reason) {
      return res.status(400).json({ error: "Reason is required" });
    }
    if (!moderatorId) {
      return res.status(400).json({ error: "Moderator ID is required" });
    }

    const post = await db.post.findUnique({
      where: { id: postId },
      include: { author: true, comments: true },
    });

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    if (action === "approve") {
      await db.post.update({
        where: { id: postId },
        data: { published: true },
      });

      // Inline notification logic instead of a service
      console.log(`[NOTIFY] Post ${postId} approved. Notifying author ${post.author.email}`);
      const notificationResult = { sent: true, to: post.author.email, type: "approval" };
      console.log(`[NOTIFY] Result:`, notificationResult);

      return res.json({
        status: "approved",
        post: { id: postId, title: post.title },
        notification: notificationResult,
      });

    } else if (action === "reject") {
      await db.post.update({
        where: { id: postId },
        data: { published: false },
      });

      // Delete all comments when rejecting (business logic mixed in)
      if (post.comments.length > 0) {
        await db.comment.deleteMany({ where: { postId } });
        console.log(`[CLEANUP] Deleted ${post.comments.length} comments from rejected post ${postId}`);
      }

      // Inline notification logic (duplicated from approve branch)
      console.log(`[NOTIFY] Post ${postId} rejected. Notifying author ${post.author.email}`);
      const notificationResult = { sent: true, to: post.author.email, type: "rejection", reason };
      console.log(`[NOTIFY] Result:`, notificationResult);

      // Inline audit logging (should be middleware or separate service)
      const auditEntry = {
        action: "reject",
        postId,
        moderatorId,
        reason,
        timestamp: new Date().toISOString(),
        deletedComments: post.comments.length,
      };
      console.log(`[AUDIT]`, JSON.stringify(auditEntry));

      return res.json({
        status: "rejected",
        reason,
        deletedComments: post.comments.length,
        notification: notificationResult,
      });

    } else if (action === "flag") {
      // Update post tags with flag (string concatenation instead of proper data model)
      const currentTags = post.tags ? post.tags.split(",") : [];
      if (!currentTags.includes("flagged")) {
        currentTags.push("flagged");
      }
      currentTags.push(`flag:${reason}`);

      await db.post.update({
        where: { id: postId },
        data: { tags: currentTags.join(",") },
      });

      // Check if post should be auto-hidden (arbitrary business rule inline)
      const flagCount = currentTags.filter((t) => t.startsWith("flag:")).length;
      if (flagCount >= 3) {
        await db.post.update({
          where: { id: postId },
          data: { published: false },
        });
        console.log(`[AUTO-HIDE] Post ${postId} auto-hidden after ${flagCount} flags`);
      }

      return res.json({
        status: "flagged",
        flagCount,
        autoHidden: flagCount >= 3,
      });

    } else {
      return res.status(400).json({ error: `Unknown action: ${action}` });
    }
  } catch (err) {
    console.error("Moderation error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Tightly coupled — duplicates logic from above
moderationRouter.post("/bulk-review", async (req, res) => {
  const { postIds, action, reason, moderatorId } = req.body;
  const results = [];

  for (const postId of postIds) {
    try {
      const post = await db.post.findUnique({ where: { id: postId } });
      if (!post) {
        results.push({ postId, status: "not_found" });
        continue;
      }

      if (action === "approve") {
        await db.post.update({ where: { id: postId }, data: { published: true } });
        results.push({ postId, status: "approved" });
      } else if (action === "reject") {
        await db.post.update({ where: { id: postId }, data: { published: false } });
        await db.comment.deleteMany({ where: { postId } });
        results.push({ postId, status: "rejected" });
      }
    } catch (err) {
      results.push({ postId, status: "error", message: String(err) });
    }
  }

  res.json({ results });
});
