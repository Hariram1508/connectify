import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, default: null, minlength: 6 },
  googleId: { type: String, default: null, sparse: true, index: true },
  authProvider: { type: String, enum: ["local", "google"], default: "local" },
  avatar: { type: String, default: "" },
  about: { type: String, default: "Hey there! I am using Connectify.", maxlength: 140 },
  lastSeen: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
