import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import { asyncHandler } from "../../utils/async-handler.js";
import * as controller from "./memberships.controller.js";

const router = Router({ mergeParams: true });

router.get(
  "/memberships",
  authenticate,
  requirePermission("users.read"),
  asyncHandler(controller.listMemberships)
);

router.get(
  "/test-permission",
  authenticate,
  requirePermission("projects.write"),
  asyncHandler(controller.testPermission)
);

export default router;
