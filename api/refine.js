import express from "express";
import dotenv from "dotenv";
import { refineHTML } from "../src/services/claude.js";

dotenv.config();

export const config = {
  maxDuration: 60,
};

const app = express();
app.use(express.json({ limit: "10mb" }));

app.post("*", async (req, res) => {
  const { html, feedback } = req.body;

  if (!html || !feedback?.trim()) {
    return res.status(400).json({ error: "html and feedback are required" });
  }

  try {
    const refined = await refineHTML(html, feedback);
    res.json({ html: refined });
  } catch (err) {
    console.error("Refine error:", err.message);
    res.status(500).json({ error: "Failed to refine HTML" });
  }
});

export default app;
