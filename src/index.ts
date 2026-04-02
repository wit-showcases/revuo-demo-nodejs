import express from "express";
import { healthRouter } from "./routes/health";
import { postsRouter } from "./routes/posts";
import { usersRouter } from "./routes/users";
import { moderationRouter } from "./routes/moderation";

const app = express();
app.use(express.json());

app.use("/health", healthRouter);
app.use("/api/posts", postsRouter);
app.use("/api/users", usersRouter);
app.use("/api/moderation", moderationRouter);

app.listen(3000, () => console.log("Server running on port 3000"));
