import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export async function getConversations(req, res) {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate("participants", "name email avatar").sort({ updatedAt: -1 });
    const result = await Promise.all(conversations.map(async (conversation) => {
      const lastMessage = await Message.findOne({ conversation: conversation._id })
        .sort({ createdAt: -1 }).populate("sender", "name");
      const otherUser = conversation.participants.find(
        (person) => person._id.toString() !== req.user._id.toString()
      );
      return { _id: conversation._id, user: otherUser, lastMessage };
    }));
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
    }).populate("participants", "name email avatar");

    if (!conversation) {
      conversation = await Conversation.create({ participants: [req.user._id, otherId] });
      conversation = await conversation.populate("participants", "name email avatar");
    }
    res.status(200).json(conversation);
  } catch (error) {
    res.status(500).json({ message: "Could not open conversation", error: error.message });
  }
}

export async function getMessages(req, res) {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId, participants: req.user._id
    });
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });

    const messages = await Message.find({ conversation: conversation._id })
      .populate("sender", "name avatar").sort({ createdAt: 1 }).limit(200);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: "Could not load messages", error: error.message });
  }
}
