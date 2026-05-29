import type { Request, Response } from "express";
import * as invitationsService from "./invitations.service.js";
import type {
  AcceptInvitationInput,
  CreateInvitationInput,
} from "./invitations.dto.js";

export async function createInvitation(req: Request, res: Response) {
  const result = await invitationsService.createInvitation(
    req.params.orgId,
    req.user!.userId,
    req.body as CreateInvitationInput
  );
  res.status(201).json(result);
}

export async function acceptInvitation(req: Request, res: Response) {
  const membership = await invitationsService.acceptInvitation(
    req.user!.userId,
    req.user!.email,
    (req.body as AcceptInvitationInput).token
  );
  res.status(200).json({ membership });
}
