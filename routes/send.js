import express from "express";
import pool from "../db.js";
import { waQueue } from "../bullmq.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const token = req.headers["authorization"];
    if (!token) {
      return res.status(401).json({ error: "No authorization token" });
    }
    const [rows] = await pool.query("SELECT * FROM devices WHERE token = ?", [
      token,
    ]);
    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid token" });
    }
    let {
      phone,
      message,
      isGroup,
      isNewsletter,
      isLid,
      action,
      delay,
      country_code,
    } = req.body;

    if (!phone || !action || !message || !country_code) {
      return res.status(400).json({
        error: "phone, action, message and country_code are required",
      });
    }
    phone = phone.toString().replace(/\D/g, "");
    if (phone.startsWith("0") && country_code) {
      phone = country_code + phone.slice(1);
    } else if (!phone.startsWith(country_code)) {
      phone = country_code + phone;
    }

    await waQueue.add(
      "wa-job",
      {
        session: rows[0].session,
        token: rows[0].token,
        phone,
        message,
        isGroup,
        isNewsletter,
        isLid,
        action,
      },
      { delay: delay || 0 }
    );

    return res.json({
      status: "queued",
      target: phone,
      action,
    });
  } catch (err) {
    console.error("Queue error:", err.message);
    return res
      .status(500)
      .json({ error: "Server error", details: err.message });
  }
});

export default router;
