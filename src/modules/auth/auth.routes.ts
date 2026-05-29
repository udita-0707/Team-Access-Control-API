import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler.js";
import { validateBody } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/authenticate.js";
import { rateLimit } from "../../middleware/rateLimit.js";
import * as controller from "./auth.controller.js";
import {
  loginSchema,
  logoutSchema,
  refreshSchema,
  signupSchema,
} from "./auth.dto.js";

const router = Router();

const AUTH_RATE_WINDOW_SECONDS = 15 * 60;

router.post(
  "/signup",
  rateLimit({
    keyPrefix: "rl:signup",
    windowSeconds: AUTH_RATE_WINDOW_SECONDS,
    maxRequests: 5,
  }),
  validateBody(signupSchema),
  asyncHandler(controller.signup)
);

router.post(
  "/login",
  rateLimit({
    keyPrefix: "rl:login",
    windowSeconds: AUTH_RATE_WINDOW_SECONDS,
    maxRequests: 5,
  }),
  validateBody(loginSchema),
  asyncHandler(controller.login)
);

router.post(
  "/refresh",
  rateLimit({
    keyPrefix: "rl:refresh",
    windowSeconds: AUTH_RATE_WINDOW_SECONDS,
    maxRequests: 20,
  }),
  validateBody(refreshSchema),
  asyncHandler(controller.refresh)
);

router.post(
  "/logout",
  validateBody(logoutSchema),
  asyncHandler(controller.logout)
);

router.get("/me", authenticate, asyncHandler(controller.me));

export default router;
