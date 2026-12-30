import User from "../models/User.js";
import { publicUser } from "./authController.js";

export async function getMe(req, res) {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(publicUser(user));
  } catch (error) {
    res.status(500).json({ message: "Could not fetch profile", error: error.message });
  }
}

export async function updateMe(req, res) {
  try {
    const { name, about, avatar } = req.body;
    const updates = {};

    if (typeof name === "string") {
      const cleanName = name.trim();
      if (!cleanName || cleanName.length > 40)
        return res.status(400).json({ message: "Name must be 1–40 characters" });
      updates.name = cleanName;
    }

    if (typeof about === "string") {
      if (about.length > 140)
        return res.status(400).json({ message: "About must be under 140 characters" });
      updates.about = about.trim();
    }

    if (typeof avatar === "string") {
      const cleanAvatar = avatar.trim();
      if (cleanAvatar && !/^https?:\/\//i.test(cleanAvatar))
        return res.status(400).json({ message: "Avatar must be a valid http(s) URL" });
      updates.avatar = cleanAvatar;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    res.json(publicUser(user));
  } catch (error) {
    res.status(500).json({ message: "Could not update profile", error: error.message });
  }
}

export async function searchUsers(req, res) {
  try {
    const q = (req.query.search || "").trim();
    const filter = { _id: { $ne: req.user._id } };
    if (q) {
      const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: safe, $options: "i" } },
        { email: { $regex: safe, $options: "i" } }
      ];
    }
    const users = await User.find(filter)
      .select("name email avatar about lastSeen")
      .sort({ name: 1 })
      .limit(25);
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Could not search users", error: error.message });
  }
}
