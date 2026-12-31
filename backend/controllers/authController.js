import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const createToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const getPrimaryClientOrigin = () => {
  const first = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/+$/, "");
  try {
    return new URL(first).origin;
  } catch {
    return "http://localhost:5173";
  }
};

export const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar || "",
  about: user.about || "Hey there! I am using Connectify.",
  authProvider: user.authProvider || "local",
  lastSeen: user.lastSeen
});

export async function register(req, res) {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password)
      return res.status(400).json({ message: "Name, email and password are required" });
    if (password.length < 6)
      return res.status(400).json({ message: "Password must contain at least 6 characters" });

    const normalizedEmail = email.toLowerCase().trim();
    if (await User.findOne({ email: normalizedEmail }))
      return res.status(409).json({ message: "Email is already registered" });

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      authProvider: "local"
    });
    res.status(201).json({ token: createToken(user._id), user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Could not create account", error: error.message });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase().trim() });
    if (!user)
      return res.status(401).json({ message: "Incorrect email or password" });
    if (!user.password && user.authProvider === "google")
      return res.status(400).json({ message: "This account uses Google Sign-In. Please click Continue with Google." });
    if (!(await bcrypt.compare(password || "", user.password || "")))
      return res.status(401).json({ message: "Incorrect email or password" });

    user.lastSeen = new Date();
    await user.save();

    res.json({ token: createToken(user._id), user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Login failed", error: error.message });
  }
}

// ---------------- Google OAuth 2.0 ----------------
export function startGoogleAuth(req, res) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  const clientOrigin = getPrimaryClientOrigin();

  if (!clientId || !redirectUri) {
    return res.redirect(
      `${clientOrigin}/login?error=${encodeURIComponent(
        "Google Login is not configured yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET & GOOGLE_REDIRECT_URI to backend/.env"
      )}`
    );
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account"
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

export async function googleAuthCallback(req, res) {
  const clientOrigin = getPrimaryClientOrigin();
  const { code, error } = req.query;

  if (error || !code) {
    return res.redirect(
      `${clientOrigin}/login?error=${encodeURIComponent("Google sign-in was cancelled")}`
    );
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: String(code),
        client_id: process.env.GOOGLE_CLIENT_ID || "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
        redirect_uri: process.env.GOOGLE_REDIRECT_URI || "",
        grant_type: "authorization_code"
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || "Failed to exchange Google code");
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const profile = await profileRes.json();
    if (!profileRes.ok || !profile.email) {
      throw new Error("Could not retrieve Google profile");
    }

    const normalizedEmail = profile.email.toLowerCase().trim();
    let user = await User.findOne({
      $or: [{ googleId: profile.id }, { email: normalizedEmail }]
    });

    if (!user) {
      user = await User.create({
        name: (profile.name || normalizedEmail.split("@")[0]).slice(0, 40),
        email: normalizedEmail,
        googleId: profile.id,
        authProvider: "google",
        avatar: profile.picture || "",
        lastSeen: new Date()
      });
    } else {
      user.googleId = user.googleId || profile.id;
      if (!user.avatar && profile.picture) user.avatar = profile.picture;
      user.lastSeen = new Date();
      await user.save();
    }

    const jwtToken = createToken(user._id);
    return res.redirect(`${clientOrigin}/login?token=${encodeURIComponent(jwtToken)}`);
  } catch (err) {
    return res.redirect(
      `${clientOrigin}/login?error=${encodeURIComponent(err.message || "Google sign-in failed")}`
    );
  }
}
