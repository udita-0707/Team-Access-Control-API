import type { Request, Response } from "express";
import { AppError } from "../../utils/errors.js";
import { listAuditLogsQuerySchema } from "./audit.dto.js";
import * as auditService from "./audit.service.js";

export async function listAuditLogs(req: Request, res: Response) {
  const parsed = listAuditLogsQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw new AppError(400, "VALIDATION_ERROR", message);
  }

  const auditLogs = await auditService.listOrgAuditLogs(
    req.params.orgId,
    parsed.data
  );

  res.status(200).json({ auditLogs });
}
