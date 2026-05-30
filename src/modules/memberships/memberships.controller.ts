import type { Request, Response } from "express";
import * as membershipsService from "./memberships.service.js";

export async function listMemberships(req: Request, res: Response) {
  const memberships = await membershipsService.listOrgMemberships(
    req.params.orgId
  );
  res.status(200).json({ memberships });
}

export async function testPermission(req: Request, res: Response) {
  res.status(200).json({ ok: true, membership: req.membership });
}
