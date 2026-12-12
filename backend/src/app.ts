
import express from "express";
import cors from "cors";
import helmet from "helmet";
import sharingRoutes from "./routes/sharing.routes.js";
import groupRoutes from "./routes/group.routes.js";
import trashRoutes from "./routes/trash.routes.js";
import authRoutes from "./routes/auth.routes";
import documentRoutes from "./routes/document.routes";
import { errorHandler } from "./middlewares/error.middleware";
import usersRoutes from "./routes/users.routes.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/sharing", sharingRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/trash", trashRoutes);
app.use("/api/users", usersRoutes);
// Keep error middleware after all routes.
app.use(errorHandler);

export default app;
