import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import { validateBody } from "../../middleware/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import * as controller from "./invitations.controller.js";
import {
  acceptInvitationSchema,
  createInvitationSchema,
} from "./invitations.dto.js";

export const orgInvitationRoutes = Router({ mergeParams: true });

orgInvitationRoutes.post(
  "/",
  authenticate,
  requirePermission("users.invite"),
  validateBody(createInvitationSchema),
  asyncHandler(controller.createInvitation)
);

export const acceptInvitationRoutes = Router();

acceptInvitationRoutes.post(
  "/accept",
  authenticate,
  validateBody(acceptInvitationSchema),
  asyncHandler(controller.acceptInvitation)
);
