import { Router } from "express";
import { refineHTML } from "../services/claude.js";

const router = Router();

router.post("/", async (req, res) => {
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

export default router;
