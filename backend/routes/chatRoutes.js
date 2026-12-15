import { Router } from "express";
import { getConversations, getMessages, openConversation } from "../controllers/chatController.js";
import { protect } from "../middleware/auth.js";
const router = Router();
router.get("/conversations", protect, getConversations);
router.post("/conversations/:userId", protect, openConversation);
router.get("/messages/:conversationId", protect, getMessages);
export default router;
