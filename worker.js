import { Worker } from "bullmq";
import axios from "axios";
import dotenv from "dotenv";
import pool from "./db.js";

dotenv.config();

const worker = new Worker(
  "wa-queue",
  async (job) => {
    const {
      session,
      token,
      phone,
      message,
      isGroup,
      isNewsletter,
      isLid,
      action,
    } = job.data;

    console.log(`Processing job ${job.id} -> ${action} to ${phone}`);

    const response = await axios.post(
      `${process.env.WA_SERVER_URL}/api/${session}/${action}`,
      {
        phone,
        message,
        isGroup: isGroup || false,
        isNewsletter: isNewsletter || false,
        isLid: isLid || false,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  },
  {
    connection: {
      host: process.env.REDIS_HOST,
      port: process.env.REDIS_PORT,
      password: process.env.REDIS_PASSWORD || undefined,
    },
  }
);

worker.on("completed", async (job) => {
  console.log(`✅ Job ${job.id} completed`);
  try {
    const [rows] = await pool.query(
      `SELECT id AS device_id, user_id FROM devices WHERE session = ? LIMIT 1`,
      [job.data.session]
    );
    if (rows.length === 0) {
      console.error(`❌ Device not found for session: ${job.data.session}`);
      return;
    }
    const device = rows[0];
    await pool.query(
      `INSERT INTO messages (user_id, device_id, message, target, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        device.user_id,
        device.device_id,
        job.data.message,
        job.data.phone,
        "sent",
      ]
    );
    console.log(`💾 Message log saved for job ${job.id}`);
  } catch (err) {
    console.error("DB insert error:", err.message);
  }
});

worker.on("failed", (job, err) => {
  console.error(`❌ Job ${job.id} failed:`, err.message);
});
