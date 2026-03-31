import express from "express";
import { healthRouter } from "./routes/health";
import { postsRouter } from "./routes/posts";
import { usersRouter } from "./routes/users";
import { analyticsRouter } from "./routes/analytics";

const app = express();
app.use(express.json());

app.use("/health", healthRouter);
app.use("/api/posts", postsRouter);
app.use("/api/users", usersRouter);
app.use("/api/analytics", analyticsRouter);

app.listen(3000, () => console.log("Server running on port 3000"));
