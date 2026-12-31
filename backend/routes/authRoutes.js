import { Router } from "express";
import {
  googleAuthCallback,
  login,
  register,
  startGoogleAuth
} from "../controllers/authController.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.get("/google", startGoogleAuth);
router.get("/google/callback", googleAuthCallback);

export default router;
