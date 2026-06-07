import { beforeEach, afterAll } from "@jest/globals";
import { prisma } from "../src/config/db.js";
import { redis } from "../src/config/redis.js";
import { resetMutableData } from "./helpers/db.js";

beforeEach(async () => {
  await resetMutableData();
  await redis.flushdb();
});

afterAll(async () => {
  await prisma.$disconnect();
  redis.disconnect();
});
