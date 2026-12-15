import jwt from "jsonwebtoken";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export function configureSocket(io) {
  const onlineUsers = new Map();

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error("Invalid socket token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.userId;
    onlineUsers.set(userId, socket.id);
    io.emit("online-users", [...onlineUsers.keys()]);

    socket.on("join-conversation", async (conversationId) => {
      const allowed = await Conversation.exists({
        _id: conversationId, participants: userId
      });
      if (allowed) socket.join(conversationId);
    });

    socket.on("send-message", async ({ conversationId, text }, callback) => {
      try {
        const cleanText = text?.trim();
        if (!cleanText || cleanText.length > 4000) throw new Error("Message must be 1–4000 characters");

        const allowed = await Conversation.exists({
          _id: conversationId, participants: userId
        });
        if (!allowed) throw new Error("Conversation not found");

        const message = await Message.create({
          conversation: conversationId, sender: userId, text: cleanText
        });
        const populated = await message.populate("sender", "name avatar");
        io.to(conversationId).emit("new-message", populated);
        callback?.({ ok: true, message: populated });
      } catch (error) {
        callback?.({ ok: false, error: error.message });
      }
    });

    socket.on("typing", async ({ conversationId, isTyping }) => {
      const allowed = await Conversation.exists({
        _id: conversationId, participants: userId
      });
      if (allowed) socket.to(conversationId).emit("typing", { userId, isTyping });
    });

    socket.on("disconnect", () => {
      if (onlineUsers.get(userId) === socket.id) onlineUsers.delete(userId);
      io.emit("online-users", [...onlineUsers.keys()]);
    });
  });
}
