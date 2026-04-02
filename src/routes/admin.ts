import { Router } from "express";
import { db } from "../db";

export const adminRouter = Router();

// No authentication/authorization check on any of these endpoints

// SQL injection via raw query
adminRouter.get("/users/search", async (req, res) => {
  const query = req.query.q as string;
  const users = await db.$queryRawUnsafe(
    `SELECT * FROM User WHERE name LIKE '%${query}%' OR email LIKE '%${query}%'`
  );
  res.json(users);
});

// Mass assignment — accepts any field including 'role'
adminRouter.put("/users/:id", async (req, res) => {
  const user = await db.user.update({
    where: { id: Number(req.params.id) },
    data: req.body,
  });
  res.json(user);
});

// Exposes all user data with no field filtering
adminRouter.get("/users/:id", async (req, res) => {
  const user = await db.user.findUnique({
    where: { id: Number(req.params.id) },
  });
  res.json(user);
});

// No rate limiting on destructive endpoint
adminRouter.delete("/users/:id", async (req, res) => {
  await db.user.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
});

// Hardcoded secret
const ADMIN_SECRET = "super-secret-admin-key-2024";

adminRouter.get("/export", async (req, res) => {
  if (req.headers["x-admin-key"] !== ADMIN_SECRET) {
    return res.status(403).json({ error: "Forbidden" });
  }
  const allData = await db.user.findMany({ include: { posts: true, comments: true } });
  res.json(allData);
});
