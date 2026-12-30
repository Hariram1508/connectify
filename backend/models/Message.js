import mongoose from "mongoose";

const reactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  emoji: { type: String, required: true, maxlength: 8 }
}, { _id: false });

const attachmentSchema = new mongoose.Schema({
  url: { type: String, required: true },
  type: { type: String, enum: ["image", "audio", "file"], required: true },
  name: { type: String, default: "" },
  mimeType: { type: String, default: "" },
  size: { type: Number, default: 0 }
}, { _id: false });

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, default: "", trim: true, maxlength: 4000 },
  attachment: { type: attachmentSchema, default: null },
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
  reactions: { type: [reactionSchema], default: [] },
  seenBy: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], default: [] },
  pinned: { type: Boolean, default: false },
  starredBy: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], default: [] },
  edited: { type: Boolean, default: false },
  deletedForEveryone: { type: Boolean, default: false }
}, { timestamps: true });

messageSchema.index({ conversation: 1, createdAt: 1 });

export default mongoose.model("Message", messageSchema);
