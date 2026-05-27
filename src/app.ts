import express from "express";
import authRoutes from "./modules/auth/auth.routes.js";
import orgRoutes from "./modules/orgs/orgs.routes.js";
import membershipRoutes from "./modules/memberships/memberships.routes.js";
import {
  acceptInvitationRoutes,
  orgInvitationRoutes,
} from "./modules/invitations/invitations.routes.js";
import sessionRoutes from "./modules/sessions/sessions.routes.js";
import auditRoutes from "./modules/audit/audit.routes.js";
import { errorHandler } from "./middleware/error-handler.js";
import { setupSwagger } from "./config/swagger.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  setupSwagger(app);

  app.use("/auth", authRoutes);
  app.use("/orgs", orgRoutes);
  app.use("/orgs/:orgId", membershipRoutes);
  app.use("/orgs/:orgId", auditRoutes);
  app.use("/orgs/:orgId/invitations", orgInvitationRoutes);
  app.use("/invitations", acceptInvitationRoutes);
  app.use("/sessions", sessionRoutes);

  app.use(errorHandler);

  return app;
}
