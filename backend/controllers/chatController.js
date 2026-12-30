import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export const messagePopulate = [
  { path: "sender", select: "name avatar" },
  {
    path: "replyTo",
    select: "text sender deletedForEveryone createdAt",
    populate: { path: "sender", select: "name" }
  }
];

export async function getConversations(req, res) {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate("participants", "name email avatar about lastSeen")
      .sort({ updatedAt: -1 });

    const result = await Promise.all(
      conversations.map(async (conversation) => {
        const [lastMessage, unreadCount] = await Promise.all([
          Message.findOne({ conversation: conversation._id })
            .sort({ createdAt: -1 })
            .populate("sender", "name"),
          Message.countDocuments({
            conversation: conversation._id,
            sender: { $ne: req.user._id },
            seenBy: { $ne: req.user._id }
          })
        ]);

        const otherUser = conversation.participants.find(
          (person) => person._id.toString() !== req.user._id.toString()
        );

        return {
          _id: conversation._id,
          user: otherUser,
          lastMessage,
          unreadCount,
          updatedAt: conversation.updatedAt
        };
      })
    );

    result.sort((a, b) => {
      const aTime = new Date(a.lastMessage?.createdAt || a.updatedAt || 0).getTime();
      const bTime = new Date(b.lastMessage?.createdAt || b.updatedAt || 0).getTime();
      return bTime - aTime;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Could not load conversations", error: error.message });
  }
}

export async function openConversation(req, res) {
  try {
    const otherId = req.params.userId;
    if (!mongoose.isValidObjectId(otherId) || otherId === req.user._id.toString())
      return res.status(400).json({ message: "Invalid user" });

    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, otherId], $size: 2 }
    }).populate("participants", "name email avatar about lastSeen");

    if (!conversation) {
      conversation = await Conversation.create({ participants: [req.user._id, otherId] });
      conversation = await conversation.populate("participants", "name email avatar about lastSeen");
    }

    res.status(200).json(conversation);
  } catch (error) {
    res.status(500).json({ message: "Could not open conversation", error: error.message });
  }
}

export async function getMessages(req, res) {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      participants: req.user._id
    });
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });

    const messages = await Message.find({ conversation: conversation._id })
      .populate(messagePopulate)
      .sort({ createdAt: 1 })
      .limit(300);

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: "Could not load messages", error: error.message });
  }
}

export async function markSeen(req, res) {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      participants: req.user._id
    });
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });

    await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: req.user._id },
        seenBy: { $ne: req.user._id }
      },
      { $addToSet: { seenBy: req.user._id } }
    );

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: "Could not mark messages as seen", error: error.message });
  }
}
