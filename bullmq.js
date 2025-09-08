import { Queue } from "bullmq";
import dotenv from "dotenv";
dotenv.config();

export const waQueue = new Queue("wa-queue", {
  connection: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
    password: process.env.REDIS_PASSWORD || undefined,
  },
});
