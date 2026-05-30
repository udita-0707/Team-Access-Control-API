import type { Request, Response } from "express";
import * as sessionsService from "./sessions.service.js";

export async function listSessions(req: Request, res: Response) {
  const sessions = await sessionsService.listActiveSessions(req.user!.userId);
  res.status(200).json({ sessions });
}

export async function revokeSession(req: Request, res: Response) {
  await sessionsService.revokeSession(req.user!.userId, req.params.sessionId);
  res.status(204).send();
}
