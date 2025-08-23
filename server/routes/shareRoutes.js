import express from "express";
import { createShareLink, accessSharedFile } from "../controllers/shareController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create share link (must be logged in)
router.post("/:filesId/share", protect, createShareLink);

// Access shared file via token (public)
router.get("/:token", accessSharedFile);

export default router;
