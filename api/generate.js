import express from "express";
import multer from "multer";
import dotenv from "dotenv";
import { generateHTML } from "../src/services/claude.js";

dotenv.config();

export const config = {
  api: { bodyParser: false },
  maxDuration: 60,
};

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.post("*", upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Image is required" });

  const allowed = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!allowed.includes(req.file.mimetype)) {
    return res.status(400).json({ error: "Image must be JPEG, PNG, GIF, or WebP" });
  }

  try {
    const html = await generateHTML(req.file.buffer, req.file.mimetype, req.body.prompt);
    res.json({ html });
  } catch (err) {
    console.error("Generation error:", err.message);
    res.status(500).json({ error: "Failed to generate HTML" });
  }
});

export default app;
