import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Express } from "express";
import swaggerUi from "swagger-ui-express";
import { parse } from "yaml";

export function setupSwagger(app: Express) {
  const specPath = join(process.cwd(), "openapi.yaml");
  const spec = parse(readFileSync(specPath, "utf8"));

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));
}
