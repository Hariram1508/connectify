import { Router } from "express";
import {
  getConversations,
  getMessages,
  markSeen,
  openConversation
} from "../controllers/chatController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.get("/conversations", protect, getConversations);
router.post("/conversations/:userId", protect, openConversation);
router.get("/messages/:conversationId", protect, getMessages);
router.post("/messages/:conversationId/seen", protect, markSeen);

export default router;
