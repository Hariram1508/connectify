import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export const messagePopulate = [
  { path: "sender", select: "name avatar" },
  {
    path: "replyTo",
    select: "text attachment sender deletedForEveryone createdAt",
    populate: { path: "sender", select: "name" }
  }
];

export function formatConversationForUser(conversation, userId) {
  const otherUser = conversation.isGroup
    ? null
    : conversation.participants.find(
        (person) => person._id.toString() !== userId.toString()
      );
  return {
    _id: conversation._id,
    isGroup: Boolean(conversation.isGroup),
    groupName: conversation.groupName || "",
    groupDescription: conversation.groupDescription || "",
    groupAvatar: conversation.groupAvatar || "",
    admin: conversation.admin || null,
    participants: conversation.participants,
    user: otherUser,
    updatedAt: conversation.updatedAt
  };
}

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

        return {
          ...formatConversationForUser(conversation, req.user._id),
          lastMessage,
          unreadCount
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
      isGroup: { $ne: true },
      participants: { $all: [req.user._id, otherId], $size: 2 }
    }).populate("participants", "name email avatar about lastSeen");

    if (!conversation) {
      conversation = await Conversation.create({
        isGroup: false,
        participants: [req.user._id, otherId]
      });
      conversation = await conversation.populate("participants", "name email avatar about lastSeen");
    }

    res.status(200).json(formatConversationForUser(conversation, req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Could not open conversation", error: error.message });
  }
}

export async function createGroup(req, res) {
  try {
    const { name, description = "", memberIds = [] } = req.body || {};
    const cleanName = name?.trim();
    if (!cleanName || cleanName.length > 60)
      return res.status(400).json({ message: "Group name must be 1–60 characters" });

    const validIds = [...new Set(
      memberIds.filter((id) => mongoose.isValidObjectId(id) && id !== req.user._id.toString())
    )];

    if (validIds.length < 1)
      return res.status(400).json({ message: "Select at least 1 other member for the group" });

    const participants = [req.user._id, ...validIds];

    let conversation = await Conversation.create({
      isGroup: true,
      groupName: cleanName,
      groupDescription: description.trim().slice(0, 200),
      admin: req.user._id,
      participants
    });

    conversation = await conversation.populate("participants", "name email avatar about lastSeen");
    res.status(201).json({
      ...formatConversationForUser(conversation, req.user._id),
      lastMessage: null,
      unreadCount: 0
    });
  } catch (error) {
    res.status(500).json({ message: "Could not create group", error: error.message });
  }
}

export async function updateGroup(req, res) {
  try {
    const { conversationId } = req.params;
    const { name, description, addMemberIds = [], removeMemberId } = req.body || {};

    const conversation = await Conversation.findOne({
      _id: conversationId,
      isGroup: true,
      participants: req.user._id
    });
    if (!conversation) return res.status(404).json({ message: "Group not found" });

    const isAdmin = conversation.admin?.toString() === req.user._id.toString();

    if (typeof name === "string" && name.trim()) {
      conversation.groupName = name.trim().slice(0, 60);
    }
    if (typeof description === "string") {
      conversation.groupDescription = description.trim().slice(0, 200);
    }

    if (Array.isArray(addMemberIds) && addMemberIds.length > 0 && isAdmin) {
      const existing = new Set(conversation.participants.map((p) => p.toString()));
      addMemberIds.forEach((id) => {
        if (mongoose.isValidObjectId(id) && !existing.has(id)) {
          conversation.participants.push(id);
        }
      });
    }

    if (removeMemberId && mongoose.isValidObjectId(removeMemberId)) {
      if (isAdmin || removeMemberId === req.user._id.toString()) {
        conversation.participants = conversation.participants.filter(
          (p) => p.toString() !== removeMemberId
        );
      }
    }

    await conversation.save();
    await conversation.populate("participants", "name email avatar about lastSeen");

    res.json(formatConversationForUser(conversation, req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Could not update group", error: error.message });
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

export async function clearChat(req, res) {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      participants: req.user._id
    });
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });

    await Message.deleteMany({ conversation: conversation._id });
    conversation.lastMessage = null;
    await conversation.save();

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: "Could not clear chat", error: error.message });
  }
}
