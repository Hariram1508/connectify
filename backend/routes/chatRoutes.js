import { Router } from "express";
import {
  clearChat,
  createGroup,
  getConversations,
  getMessages,
  markSeen,
  openConversation,
  updateGroup
} from "../controllers/chatController.js";
import { uploadFile } from "../controllers/uploadController.js";
import { chatWithAI } from "../controllers/aiController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.get("/conversations", protect, getConversations);
router.post("/conversations/group", protect, createGroup);
router.patch("/conversations/:conversationId/group", protect, updateGroup);
router.post("/conversations/:userId", protect, openConversation);
router.delete("/conversations/:conversationId/messages", protect, clearChat);
router.get("/messages/:conversationId", protect, getMessages);
router.post("/messages/:conversationId/seen", protect, markSeen);
router.post("/upload", protect, uploadFile);
router.post("/ai/chat", protect, chatWithAI);

export default router;
