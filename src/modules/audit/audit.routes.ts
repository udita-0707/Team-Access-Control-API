import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import { asyncHandler } from "../../utils/async-handler.js";
import * as controller from "./audit.controller.js";

const router = Router({ mergeParams: true });

router.get(
  "/audit-logs",
  authenticate,
  requirePermission("users.read"),
  asyncHandler(controller.listAuditLogs)
);

export default router;
