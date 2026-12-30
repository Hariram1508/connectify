import { Router } from "express";
import { getMe, searchUsers, updateMe } from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);
router.get("/", protect, searchUsers);

export default router;
