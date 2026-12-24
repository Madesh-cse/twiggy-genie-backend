import mongoose from "mongoose";
import Conversation, {type IPendingOrderConfirmation,} from "../models/conversation.model.js";

const MAX_HISTORY_MESSAGES = 20;

export const createConversation = async ( userId: string,): Promise<string> => {
  const conversation = await Conversation.create({
    user: userId,
    title: "New conversation",
    messages: [],
  });

  return conversation._id.toString();
};

export const getConversationHistory = async (userId: string,conversationId: string,) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new Error("Invalid conversation ID.");
  }
  const conversation = await Conversation.findOne({
    _id: conversationId,
    user: userId,
  }).select("messages");

  if (!conversation) {
    throw new Error("Conversation not found.");
  }

  return conversation.messages
    .slice(-MAX_HISTORY_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: message.content,
    }));
};

export const saveConversationMessages = async (userId: string,conversationId: string, messages: Array<{
    role: "user" | "assistant";
    content: string;
  }>,
): Promise<void> => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new Error("Invalid conversation ID.");
  }

  const conversation = await Conversation.findOneAndUpdate(
    {
      _id: conversationId,
      user: userId,
    },
    {
      $push: {
        messages: {
          $each: messages,
        },
      },
      $set: {
        lastActivityAt: new Date(),
      },
    },
    { new: true },
  );

  if (!conversation) {
    throw new Error("Conversation not found.");
  }
};


// Get the pending order confirmation 
export const getPendingOrderConfirmation = async (userId: string,conversationId: string,): Promise<IPendingOrderConfirmation | null> => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new Error("Invalid conversation ID.");
  }
  const conversation = await Conversation.findOne({
    _id: conversationId,
    user: userId,
  }).select("pendingOrderConfirmation");

  if (!conversation) {
    throw new Error("Conversation not found.");
  }

  const pending = conversation.pendingOrderConfirmation;
  if (!pending) {
    return null;
  }

  if (pending.expiresAt.getTime() <= Date.now()) {
    await clearPendingOrderConfirmation(userId, conversationId);
    return null;
  }

  return {
    confirmationId: pending.confirmationId,
    expiresAt: pending.expiresAt,
    standardApproved: pending.standardApproved,
    requiresHighValueApproval: pending.requiresHighValueApproval,
    highValueApproved: pending.highValueApproved,
  };
};

// save the pending order confirmation
export const savePendingOrderConfirmation = async (userId: string, conversationId: string,confirmation: IPendingOrderConfirmation,): Promise<void> => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new Error("Invalid conversation ID.");
  }

  const conversation = await Conversation.findOneAndUpdate(
    {
      _id: conversationId,
      user: userId,
    },
    {
      $set: {
        pendingOrderConfirmation: confirmation,
        lastActivityAt: new Date(),
      },
    },
  );

  if (!conversation) {
    throw new Error("Conversation not found.");
  }
};

// Clear all the pedning confirmation order
export const clearPendingOrderConfirmation = async (userId: string,conversationId: string,): Promise<void> => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new Error("Invalid conversation ID.");
  }
  const conversation = await Conversation.findOneAndUpdate(
    {
      _id: conversationId,
      user: userId,
    },
    {
      $set: {
        pendingOrderConfirmation: null,
        lastActivityAt: new Date(),
      },
    },
  );

  if (!conversation) {
    throw new Error("Conversation not found.");
  }
};


// list the conversation based on the conversationID

export const listConversations = async (userId: string) => {
  const conversations = await Conversation.find({
    user: userId,
  })
    .select("title messages lastActivityAt createdAt updatedAt")
    .sort({ lastActivityAt: -1 })
    .lean();

  return conversations.map((conversation) => ({
    conversationId: conversation._id.toString(),
    title: conversation.title,
    messageCount: conversation.messages.length,
    lastActivityAt: conversation.lastActivityAt,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  }));
};

// Get the conversation Details with the concersationID

export const getConversationDetails = async (userId: string,conversationId: string,) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new Error("Invalid conversation ID.");
  }
  const conversation = await Conversation.findOne({
    _id: conversationId,
    user: userId,
  }).lean();
  if (!conversation) {
    throw new Error("Conversation not found.");
  }
  return {
    conversationId: conversation._id.toString(),
    title: conversation.title,
    messages: conversation.messages,
    lastActivityAt: conversation.lastActivityAt,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
};



export const deleteConversation = async (userId: string,conversationId: string,): Promise<void> => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new Error("Invalid conversation ID.");
  }
  const conversation = await Conversation.findOneAndDelete({
    _id: conversationId,
    user: userId,
  });
  if (!conversation) {
    throw new Error("Conversation not found.");
  }
};


