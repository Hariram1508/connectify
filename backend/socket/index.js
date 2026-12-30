import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { messagePopulate } from "../controllers/chatController.js";

const ALLOWED_REACTIONS = new Set(["👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "🎉"]);

export function configureSocket(io) {
  // userId -> Set of socketIds (supports multiple tabs/devices cleanly)
  const onlineUsers = new Map();

  const emitOnlineUsers = () => {
    io.emit("online-users", [...onlineUsers.keys()]);
  };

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

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    // Join personal room for notifications & sidebar updates
    socket.join(`user:${userId}`);
    emitOnlineUsers();

    socket.on("join-conversation", async (conversationId) => {
      if (!mongoose.isValidObjectId(conversationId)) return;
      const allowed = await Conversation.exists({
        _id: conversationId,
        participants: userId
      });
      if (allowed) socket.join(conversationId);
    });

    socket.on("send-message", async ({ conversationId, text, replyTo }, callback) => {
      try {
        if (!mongoose.isValidObjectId(conversationId))
          throw new Error("Invalid conversation");

        const cleanText = text?.trim();
        if (!cleanText || cleanText.length > 4000)
          throw new Error("Message must be 1–4000 characters");

        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: userId
        });
        if (!conversation) throw new Error("Conversation not found");

        let validReplyId = null;
        if (replyTo && mongoose.isValidObjectId(replyTo)) {
          const replyExists = await Message.exists({
            _id: replyTo,
            conversation: conversationId
          });
          if (replyExists) validReplyId = replyTo;
        }

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          text: cleanText,
          replyTo: validReplyId,
          seenBy: [userId]
        });

        conversation.lastMessage = message._id;
        conversation.updatedAt = new Date();
        await conversation.save();

        const populated = await Message.findById(message._id).populate(messagePopulate);

        // Emit to everyone currently inside the conversation room
        io.to(conversationId).emit("new-message", populated);

        // Emit to every participant's personal room so sidebar & unread badges update even when not viewing that chat
        conversation.participants.forEach((participantId) => {
          io.to(`user:${participantId.toString()}`).emit("conversation-updated", {
            conversationId,
            message: populated
          });
        });

        callback?.({ ok: true, message: populated });
      } catch (error) {
        callback?.({ ok: false, error: error.message });
      }
    });

    socket.on("mark-seen", async ({ conversationId }) => {
      try {
        if (!mongoose.isValidObjectId(conversationId)) return;
        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: userId
        });
        if (!conversation) return;

        const result = await Message.updateMany(
          {
            conversation: conversationId,
            sender: { $ne: userId },
            seenBy: { $ne: userId }
          },
          { $addToSet: { seenBy: userId } }
        );

        if (result.modifiedCount > 0) {
          const payload = { conversationId, seenByUserId: userId };
          io.to(conversationId).emit("messages-seen", payload);
          conversation.participants.forEach((participantId) => {
            io.to(`user:${participantId.toString()}`).emit("messages-seen", payload);
          });
        }
      } catch {
        // Silent failure for read receipt sync
      }
    });

    socket.on("react-message", async ({ messageId, emoji }, callback) => {
      try {
        if (!mongoose.isValidObjectId(messageId) || !ALLOWED_REACTIONS.has(emoji))
          throw new Error("Invalid reaction");

        const message = await Message.findById(messageId);
        if (!message || message.deletedForEveryone)
          throw new Error("Message not found");

        const allowed = await Conversation.exists({
          _id: message.conversation,
          participants: userId
        });
        if (!allowed) throw new Error("Not authorized");

        const existingIndex = message.reactions.findIndex(
          (r) => r.user.toString() === userId && r.emoji === emoji
        );

        if (existingIndex >= 0) {
          message.reactions.splice(existingIndex, 1);
        } else {
          // One active reaction per user per message (replaces previous)
          message.reactions = message.reactions.filter((r) => r.user.toString() !== userId);
          message.reactions.push({ user: userId, emoji });
        }

        await message.save();
        const populated = await Message.findById(message._id).populate(messagePopulate);
        io.to(message.conversation.toString()).emit("message-updated", populated);
        callback?.({ ok: true, message: populated });
      } catch (error) {
        callback?.({ ok: false, error: error.message });
      }
    });

    socket.on("edit-message", async ({ messageId, text }, callback) => {
      try {
        if (!mongoose.isValidObjectId(messageId)) throw new Error("Invalid message");
        const cleanText = text?.trim();
        if (!cleanText || cleanText.length > 4000)
          throw new Error("Message must be 1–4000 characters");

        const message = await Message.findById(messageId);
        if (!message || message.deletedForEveryone)
          throw new Error("Message not found");
        if (message.sender.toString() !== userId)
          throw new Error("You can only edit your own messages");

        message.text = cleanText;
        message.edited = true;
        await message.save();

        const populated = await Message.findById(message._id).populate(messagePopulate);
        const convId = message.conversation.toString();
        io.to(convId).emit("message-updated", populated);

        const conversation = await Conversation.findById(convId);
        if (conversation?.lastMessage?.toString() === messageId) {
          conversation.participants.forEach((participantId) => {
            io.to(`user:${participantId.toString()}`).emit("conversation-updated", {
              conversationId: convId,
              message: populated
            });
          });
        }
        callback?.({ ok: true, message: populated });
      } catch (error) {
        callback?.({ ok: false, error: error.message });
      }
    });

    socket.on("delete-message", async ({ messageId }, callback) => {
      try {
        if (!mongoose.isValidObjectId(messageId)) throw new Error("Invalid message");

        const message = await Message.findById(messageId);
        if (!message) throw new Error("Message not found");
        if (message.sender.toString() !== userId)
          throw new Error("You can only delete your own messages");

        message.text = "This message was deleted";
        message.deletedForEveryone = true;
        message.reactions = [];
        message.edited = false;
        await message.save();

        const populated = await Message.findById(message._id).populate(messagePopulate);
        const convId = message.conversation.toString();
        io.to(convId).emit("message-updated", populated);

        const conversation = await Conversation.findById(convId);
        if (conversation) {
          conversation.participants.forEach((participantId) => {
            io.to(`user:${participantId.toString()}`).emit("conversation-updated", {
              conversationId: convId,
              message: populated
            });
          });
        }
        callback?.({ ok: true, message: populated });
      } catch (error) {
        callback?.({ ok: false, error: error.message });
      }
    });

    socket.on("typing", async ({ conversationId, isTyping }) => {
      if (!mongoose.isValidObjectId(conversationId)) return;
      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: userId
      }).select("participants");
      if (!conversation) return;

      const payload = { conversationId, userId, isTyping: Boolean(isTyping) };
      socket.to(conversationId).emit("typing", payload);
      conversation.participants.forEach((participantId) => {
        const pid = participantId.toString();
        if (pid !== userId) {
          io.to(`user:${pid}`).emit("typing", payload);
        }
      });
    });

    socket.on("disconnect", async () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          const now = new Date();
          User.findByIdAndUpdate(userId, { lastSeen: now }).catch(() => {});
          io.emit("user-last-seen", { userId, lastSeen: now.toISOString() });
        }
      }
      emitOnlineUsers();
    });
  });
}
