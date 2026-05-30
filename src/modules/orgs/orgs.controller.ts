import type { Request, Response } from "express";
import * as orgsService from "./orgs.service.js";
import type { CreateOrgInput } from "./orgs.dto.js";

export async function createOrg(req: Request, res: Response) {
  const org = await orgsService.createOrg(
    req.user!.userId,
    (req.body as CreateOrgInput).name
  );
  res.status(201).json({ org });
}
