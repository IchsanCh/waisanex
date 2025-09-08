import express from "express";
import dotenv from "dotenv";
import sendRoute from "./routes/send.js";
import { appUrl } from "./config.js";

dotenv.config();
const app = express();

app.use(express.json());
app.use("/send", sendRoute);

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Express API running ats ${appUrl}`);
});
