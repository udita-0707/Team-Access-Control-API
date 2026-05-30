import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateBody } from "../../middleware/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import * as controller from "./orgs.controller.js";
import { createOrgSchema } from "./orgs.dto.js";

const router = Router();

router.post(
  "/",
  authenticate,
  validateBody(createOrgSchema),
  asyncHandler(controller.createOrg)
);

export default router;
