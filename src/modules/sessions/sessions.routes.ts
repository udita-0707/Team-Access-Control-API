import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import * as controller from "./sessions.controller.js";

const router = Router();

router.get("/", authenticate, asyncHandler(controller.listSessions));

router.delete(
  "/:sessionId",
  authenticate,
  asyncHandler(controller.revokeSession)
);

export default router;
