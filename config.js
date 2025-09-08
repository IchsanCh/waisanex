import dotenv from "dotenv";
dotenv.config();

export const appUrl =
  process.env.APP_URL || `http://localhost:${process.env.PORT}`;
