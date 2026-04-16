import express from "express";
import multer from "multer";
import dotenv from "dotenv";
import { compareImageWithHTML } from "../src/services/claude.js";

dotenv.config();

export const config = {
  api: { bodyParser: false },
  maxDuration: 60,
};

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.post("*", upload.single("image"), async (req, res) => {
  const { html } = req.body;

  if (!req.file) return res.status(400).json({ error: "Original image is required" });
  if (!html) return res.status(400).json({ error: "Generated HTML is required" });

  try {
    const diff = await compareImageWithHTML(req.file.buffer, req.file.mimetype, html);
    res.json(diff);
  } catch (err) {
    console.error("Compare error:", err.message);
    res.status(500).json({ error: "Failed to compare" });
  }
});

export default app;
