import { Router } from "express";
import multer from "multer";
import { generateHTML } from "../services/claude.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post("/", upload.single("image"), async (req, res) => {
  const { prompt } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: "Image is required" });
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!allowedTypes.includes(req.file.mimetype)) {
    return res.status(400).json({ error: "Image must be JPEG, PNG, GIF, or WebP" });
  }

  try {
    const html = await generateHTML(req.file.buffer, req.file.mimetype, prompt);
    res.json({ html });
  } catch (err) {
    console.error("Generation error:", err.message);
    res.status(500).json({ error: "Failed to generate HTML" });
  }
});

export default router;
