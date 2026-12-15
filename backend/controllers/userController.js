import User from "../models/User.js";

export async function searchUsers(req, res) {
  try {
    const q = (req.query.search || "").trim();
    const filter = { _id: { $ne: req.user._id } };
    if (q) filter.$or = [
      { name: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
      { email: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }
    ];
    const users = await User.find(filter).select("name email avatar").limit(20);
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Could not search users", error: error.message });
  }
}
