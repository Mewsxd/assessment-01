
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { getUsersController } from "../controllers/users/users.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getUsersController);

export default router;
