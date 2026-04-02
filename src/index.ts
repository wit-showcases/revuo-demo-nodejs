import express from "express";
import { healthRouter } from "./routes/health";
import { postsRouter } from "./routes/posts";
import { usersRouter } from "./routes/users";
import { adminRouter } from "./routes/admin";

const app = express();
app.use(express.json());

app.use("/health", healthRouter);
app.use("/api/posts", postsRouter);
app.use("/api/users", usersRouter);
app.use("/api/admin", adminRouter);

app.listen(3000, () => console.log("Server running on port 3000"));
